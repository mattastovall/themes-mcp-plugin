"""One project, one locally paired web client, no inbound remote sockets."""
import json
import os
import queue
import secrets
import shutil
import subprocess
import threading
import time
import sys
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from projects import HOME, ID, read, resolve, location, write, locked
from replica import Replica, sources, valid, digest


def inventory(root):
    result=[]
    for path,file in sorted(sources(root)):
        stat=file.stat()
        result.append(dict(path=path,size=stat.st_size,modified=stat.st_mtime_ns//1000000))
    return result


def origin_session(pid,root):
    # Never trust thread identities supplied by an imported project or browser.
    binding=read(HOME/"bindings"/(pid+".json"),{})
    if binding.get("root")==str(root) and ID.fullmatch(binding.get("id","")):
        return binding["id"]


def codex(root,thread,question=None,edit=False):
    if not thread or not ID.fullmatch(thread):
        raise ValueError("Register the original conversation first.")
    proc=subprocess.Popen(["codex","app-server","--listen","stdio://"],cwd=root,
        stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
    events=queue.Queue()
    def collect():
        for line in proc.stdout:
            try:events.put(json.loads(line))
            except ValueError:continue
        events.put(None)
    threading.Thread(target=collect,daemon=True).start()
    def send(**data):
        proc.stdin.write(json.dumps(data)+"\n")
        proc.stdin.flush()
    def event():
        try:row=events.get(timeout=150)
        except queue.Empty:raise ValueError("Codex timed out. Check the original thread before retrying.")
        if row is None:raise ValueError("Codex app server exited.")
        if "id" in row and "method" in row:
            send(id=row["id"],error={"code":-32601,"message":"Requires native approval"})
        return row
    def rpc(n,method,**params):
        send(id=n,method=method,params=params)
        while True:
            row=event()
            if row.get("id")==n and "method" not in row:
                if "error" in row:raise ValueError(method+" failed: "+row["error"]["message"][:180])
                return row["result"]
    try:
        rpc(1,"initialize",clientInfo={"name":"themes_workspace","title":"Themes","version":"1.0.0"})
        send(method="initialized")
        current=rpc(2,"thread/read",threadId=thread,includeTurns=False)["thread"]
        if current["id"]!=thread or current["status"]["type"] not in ("idle","notLoaded"):
            raise ValueError("Original thread busy or unavailable.")
        if not question:return {"id":thread,"status":current["status"]["type"]}
        sandbox="workspace-write" if edit else "read-only"
        resumed=rpc(3,"thread/resume",threadId=thread,excludeTurns=True,cwd=str(root),sandbox=sandbox,approvalPolicy="never")
        if resumed["thread"]["id"]!=thread or resumed["thread"]["status"]["type"]=="active":
            raise ValueError("Could not resume an idle original session.")
        prompt="Themes project "+root.name+". Stay in this project. "+("Make changes only in this project." if edit else "Read only. Do not edit files or call external tools.")+"\n"+question
        policy=dict(type="workspaceWrite",writableRoots=[str(root)],networkAccess=False,excludeTmpdirEnvVar=True,excludeSlashTmp=True) if edit else dict(type="readOnly",networkAccess=False)
        turn=rpc(4,"turn/start",threadId=thread,input=[dict(type="text",text=prompt,text_elements=[])],sandboxPolicy=policy,approvalPolicy="never")["turn"]["id"]
        answer=[]
        while True:
            row=event()
            params=row.get("params",{})
            if params.get("threadId")!=thread:continue
            if row.get("method")=="item/completed" and params.get("turnId")==turn:
                item=params["item"]
                if item["type"]=="agentMessage":answer.append(item["text"])
            if row.get("method")=="turn/completed" and params["turn"]["id"]==turn:
                if params["turn"]["status"]!="completed" or not answer:raise ValueError("Check the original chat for the interrupted turn.")
                return {"turn":turn,"answer":answer[-1]}
    finally:
        proc.stdin.close()
        try:proc.wait(timeout=4)
        except subprocess.TimeoutExpired:
            proc.terminate()
            try:proc.wait(timeout=3)
            except subprocess.TimeoutExpired:proc.kill();proc.wait()


def other_client(root,client,thread,question):
    if not thread or not ID.fullmatch(thread):
        raise ValueError("No matching local session.")
    prompt="Read-only project question for "+root.name+". No changes or external actions.\n"+question
    if client=="claude":
        args=["claude","--resume",thread,"--print","--tools","","--strict-mcp-config","--disable-slash-commands","--permission-mode","dontAsk"]
    elif client=="cursor":
        args=["cursor-agent","--resume",thread,"--print","--mode","ask","--sandbox","enabled","--workspace",str(root)]
    else:
        raise ValueError("Unsupported client.")
    try:
        response=subprocess.run(args,cwd=root,input=prompt,text=True,capture_output=True,timeout=150)
    except subprocess.TimeoutExpired:
        raise ValueError("Timed out. Check the original chat before retrying.")
    if response.returncode or not response.stdout.strip():
        raise ValueError("Open the original client to verify the session and sign-in.")
    return {"answer":response.stdout.strip()}


def serve(pid,allow_edit=False):
    root,p=resolve(pid)
    thread=origin_session(pid,root)
    client=read(HOME/"bindings"/(pid+".json"),{}).get("client","codex")
    if client not in ("codex","claude","cursor"):
        raise ValueError("Unsupported client")
    if client!="codex" and allow_edit:
        raise ValueError("Edits require a Codex connection.")
    token=secrets.token_urlsafe(32)
    busy=threading.Lock()
    origins={"https://www.themegen.ai","https://themegen.ai"}
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def headers_for(self,status,mime="application/json",size=None):
            self.send_response(status)
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Content-Type",mime)
            self.send_header("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'")
            if size is not None:self.send_header("Content-Length",str(size))
            origin=self.headers.get("Origin")
            if origin in origins:
                self.send_header("Access-Control-Allow-Origin",origin)
                self.send_header("Access-Control-Allow-Methods","POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers","Authorization, Content-Type")
                self.send_header("Access-Control-Allow-Private-Network","true")
            self.end_headers()
        def do_GET(self):
            # The local page is public only on loopback. It contains no project
            # data or credentials and must pair using the same bearer as Themes.
            if self.headers.get("Host")!=host or self.path!="/workspace/"+pid:
                return self.reply({"error":"Unknown workspace."},404)
            nonce=secrets.token_urlsafe(24)
            html=Path(__file__).with_name("workspace.html").read_text().replace("__NONCE__",nonce).encode()
            self.send_response(200)
            self.send_header("Content-Type","text/html; charset=utf-8")
            self.send_header("Cache-Control","no-store")
            self.send_header("Referrer-Policy","no-referrer")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Content-Security-Policy",f"default-src 'none'; connect-src 'self'; script-src 'nonce-{nonce}'; style-src 'nonce-{nonce}'; img-src blob:; media-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.send_header("Content-Length",str(len(html)))
            self.end_headers()
            self.wfile.write(html)
        def do_OPTIONS(self):self.headers_for(204)
        def reply(self,data,status=200):
            body=json.dumps(data).encode()
            self.headers_for(status,size=len(body))
            self.wfile.write(body)
        def do_POST(self):
            if (self.headers.get("Host")!=host or self.headers.get("Origin") not in origins | {"http://"+host}
                or not secrets.compare_digest(self.headers.get("Authorization",""),"Bearer "+token)
                or self.path!="/"+pid):
                return self.reply({"error":"Connection denied."},403)
            try:
                size=int(self.headers.get("Content-Length","0"))
                if not 0<size<=1048576:raise ValueError("Invalid request size.")
                req=json.loads(self.rfile.read(size))
                action=req["action"]
                if action=="connect":
                    return self.reply(dict(projectId=pid,files=inventory(root),threadId=thread,client=client,edit=allow_edit,versions=resolve(pid)[1]["versions"]))
                if action in ("file","save"):
                    path=req["path"]
                    if not valid(path):raise ValueError("Excluded path.")
                    file=location(root,path)
                    if file!=root/path:raise ValueError("Linked file.")
                    if action=="file":
                        with file.open("rb") as src:
                            self.headers_for(200,"application/octet-stream",os.fstat(src.fileno()).st_size)
                            shutil.copyfileobj(src,self.wfile)
                        return
                if not busy.acquire(False):raise ValueError("Another operation is running.")
                try:
                    if action=="ask":
                        question=req["question"].strip()
                        if not question or len(question)>12000:raise ValueError("Invalid message.")
                        edit=bool(req.get("edit"))
                        if edit and not allow_edit:raise ValueError("Start the companion with --edit to make changes.")
                        if edit:
                            store=Replica()
                            store.sync(pid,root,store.head(pid)["revision"])
                        result=codex(root,thread,question,edit) if client=="codex" else other_client(root,client,thread,question)
                        if edit:
                            store.sync(pid,root,store.head(pid)["revision"])
                        return self.reply(result)
                    if action=="snapshot":
                        store=Replica()
                        result=store.sync(pid,root,store.head(pid)["revision"])
                        return self.reply({"revision":result["revision"],"count":len(result["files"])})
                    if action=="save" and allow_edit:
                        if file.suffix.lower() not in (".py",".md",".json",".js",".ts",".txt",".css",".html",".tsx",".jsx"):raise ValueError("Unsupported format.")
                        store=Replica()
                        snap=store.sync(pid,root,store.head(pid)["revision"])
                        if snap["files"].get(path)!=req["expected"] or digest(file)!=req["expected"]:raise ValueError("File changed. Reload before editing.")
                        import tempfile
                        with tempfile.NamedTemporaryFile(dir=file.parent,delete=False) as temp:
                            temp.write(req["text"].encode())
                        os.chmod(temp.name,file.stat().st_mode & 0o777)
                        os.replace(temp.name,file)
                        return self.reply({"revision":store.sync(pid,root,snap["revision"])["revision"]})
                    raise ValueError("Action unavailable.")
                finally:busy.release()
            except (ValueError,KeyError,OSError,TypeError) as e:
                self.reply({"error":str(e)[:220] if isinstance(e,ValueError) else "Local request failed."},400)
    server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    host="127.0.0.1:"+str(server.server_port)
    server.daemon_threads=False
    server.timeout=1
    print("Themes pairing code (private, 30 minutes):",str(server.server_port)+"."+token,flush=True)
    print("In-app browser: http://"+host+"/workspace/"+pid, flush=True)
    until=time.monotonic()+1800
    try:
        while time.monotonic()<until:server.handle_request()
    finally:server.server_close()
