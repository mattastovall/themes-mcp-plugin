// Classic scripts. No runtime type packages required.
type ThemesInput = string | Blob | ArrayBuffer | ArrayBufferView
type ThemesControl = {name:string;value:number;min:number;max:number}
type ThemesKey = {t:number;eye:number[];aim:number[];roll?:number;fov?:number;cut?:boolean}
type ThemesMovie = {mp4?:boolean;bitrate?:number;audio?:AudioBuffer;signal?:AbortSignal;progress?:(done:number,total:number)=>void}
type ThemesContext = {
  scene:any; camera:any; renderer:any; controls:Record<string,number>; labels:Record<string,string>
  path:ThemesKey[]; fps:number; duration:number; targets:Map<string,any>
  frame(fn:(time:number,frame:number)=>void):void
  studio(color?:string,intensity?:number):any
  random():number
  hasElement(name:string):boolean
  element(name:string):Promise<any>
  physics(gravity?:number[]):Promise<any>
  track(name:string,object:any):void
}
type ThemesSetup = (context:ThemesContext)=>void|Promise<void>
type ThemesOptions = {
  width?:number;height?:number;fps?:number;frames?:number;seed?:number;start?:number
  labels?:Record<string,string>;path?:ThemesKey[];assets?:Record<string,ThemesInput>
  controls?:ThemesControl[];bindings?:{target:string;property:string;control?:string;keys?:{t:number;value:number}[];value?:number}[]
  pivot?:number[];onFrame?:(frame:number)=>void
}
interface ThemesPlayer {
  ctx:ThemesContext;canvas:HTMLCanvasElement;values:Record<string,number>;readonly frame:number;readonly playing:boolean
  play(rate?:number):void;pause():void;seek(i:number):void;change(values:Record<string,number>):void;dispose():void
  export(options?:ThemesMovie & {start?:number;end?:number}):Promise<Blob>
}
declare namespace Themes {
  const version:'1.0.0', controls:any, layers:any, shorts:any
  function canvas(w:number,h:number):HTMLCanvasElement
  function bytes(input:ThemesInput):Promise<ArrayBuffer>
  function image(input:ThemesInput):Promise<ImageBitmap>
  function font(family:string,input:ThemesInput):Promise<FontFace>
  function composite(ctx:CanvasRenderingContext2D,source:CanvasImageSource,options?:{x?:number;y?:number;width?:number;height?:number;rotate?:number;alpha?:number;blend?:GlobalCompositeOperation;filter?:string}):void
  function type(ctx:CanvasRenderingContext2D,text:string,options?:{size?:number;family?:string;weight?:number;align?:CanvasTextAlign;color?:string;leading?:number;x?:number;y?:number;maxWidth?:number}):void
  function timeline(clips:{start:number;end:number;draw:(t:number,u:number,...args:any[])=>void}[]):(t:number,...args:any[])=>void
  function mix(tracks:{input:ThemesInput|AudioBuffer;start?:number;offset?:number;gain?:number}[],duration:number,rate?:number):Promise<AudioBuffer>
  function download(data:Blob,name:string):void
  function png(canvas:HTMLCanvasElement):Promise<Blob>
  function movie(canvas:HTMLCanvasElement,options:ThemesMovie & {fps:number;frames:number;draw:(frame:number)=>void|Promise<void>}):Promise<Blob>
  const exportFrame:Function, mountArtwork:Function
}
declare namespace Themes3D {
  const THREE:any, recipes:Record<string,ThemesSetup>
  function mount(canvas:HTMLCanvasElement,setup:ThemesSetup,options?:ThemesOptions):Promise<ThemesPlayer>
  function defineScene(setup:ThemesSetup):ThemesSetup
  function random(seed:number):()=>number
  function rail(keys:ThemesKey[],options?:{constantSpeed?:boolean;orientation?:'aim'|'quaternion'}):(camera:any,t:number)=>void
  function curve(keys:{t:number;value:number;slope?:number;tangent?:number}[],t:number):number
  const context:Function, spline:Function, cloner:Function, field:Function, material:Function, particles:Function, detail:Function,
    fly:Function, distribute:Function, mannequin:Function, humanoid:Function, horizon:Function, motionRecorder:Function
}

interface ThemesCanvasContext {
  g:CanvasRenderingContext2D; width:number; height:number; fps:number; frames:number
  controls:Record<string,number>; labels:Record<string,string>
}
type ThemesCanvasSetup=(ctx:ThemesCanvasContext)=>{draw:(seconds:number,frame:number)=>void;audio?:AudioBuffer}
type StageSettings=ThemesOptions & {title:string;frames:number;fps:number;controls:ThemesControl[];shots?:{start:number;name:string}[]}
type ThemesCanvasPlayer=Omit<ThemesPlayer,'ctx'> & {ctx:CanvasRenderingContext2D}
type StageExample={settings:StageSettings & {engine:'canvas'};setup:ThemesCanvasSetup}|{settings:StageSettings & {engine:'three'};setup:ThemesSetup}
declare const ThemesExample:StageExample
declare namespace ThemesStage {
  function onsets(audio:AudioBuffer,options?:{minGap?:number;threshold?:number}):number[]
  function open(root:HTMLElement,example:StageExample):Promise<ThemesPlayer|ThemesCanvasPlayer>
  function canvas(surface:HTMLCanvasElement,setup:ThemesCanvasSetup,settings:StageSettings):Promise<ThemesCanvasPlayer>
}

declare namespace ThemesFilm {
  type Point = [number,number,number]
  interface Rig {
    hinge(name:string,parent:any,pivot:Point,axis:Point,start:number,end:number):any
    slide(name:string,parent:any,origin:Point,axis:Point,start:number,end:number):any
    set(name:string,u:number):void
    mate(name:string,a:any,pointA:Point,b:any,pointB:Point,tolerance:number,at?:"always"|number):void
    track(name:string,mesh:any,from:Point,to:Point):void
    inspect(pose:(u:number)=>void):Inspection
  }
  interface Inspection {
    issues:string[]
    size:Point
    center:Point
    joints:string[]
    edges:string[]
    poses:{u:number,floor:number,edges:Point[][],contacts:{name:string,gap:number,tolerance:number,required:boolean}[]}[]
  }
  type Size = Point | [number,number,number,"disc"]
  type BuildContext = {T:any,F:typeof ThemesFilm,root:any,rig:Rig,brand:typeof brand}
  interface Workbench {
    base(name:string,size:Size,material:any):string
    stack(name:string,parent:string,x:number,rear:number,size:Point,material:any):string
    face(name:string,parent:string,side:"front"|"top",x:number,y:number,size:Size,material:any,angle?:number,drive?:["slide"|"spin",number]|null):string
    disc(diameter:number,depth:number):[number,number,number,"disc"]
    label(parent:string,text:string,width:number,color?:number|string,x?:number,y?:number):any
    lamp(parent:string,color:number|string,power?:number,at?:number):void
    mesh(id:string):any
    finish(feature:string):Product
  }
  function workbench(ctx:BuildContext):Workbench
  type Product = {pose:(u:number)=>void,issues?:string[]}
  type Assembly = Product & {root:any, report:Inspection, readonly travel:number}
  function mechanism(root:any):Rig
  function brand(parent:any,label:string,width:number,color?:number|string):any
  function assemble(ctx:ThemesContext,build:(args:BuildContext)=>Product|Promise<Product>):Promise<Assembly>
  function proofSheet(ctx:ThemesContext,assembly:Assembly):string
  type Sample = (seconds:number)=>number
  type Path3 = (seconds:number)=>number[]
  function curve<T extends number | number[]>(keys:[number,T,T?][]):(seconds:number)=>T
  function drop(seconds:number,height:number,gravity?:number,restitution?:number):number
  function settle(seconds:number,hz?:number,decay?:number):number
  function lens(camera:any,options:{eye:Path3|number[],aim:Path3|number[],roll?:Sample|number,fov?:Sample|number}):(seconds:number)=>void
  function project(camera:any,part:any,from:number[],to:number[]):number[]
  function carry(camera:any,shoot:(seconds:number)=>void,readEdge:(seconds:number)=>number[],options:{at:number;fps:number;pose:number[];velocity:number[];blend?:number}):(seconds:number)=>void
  function join(samples:number[][],fps:number):{before:number[],after:number[],velocityJump:number[],gap:number[],directionCos:number|null}
  function turned(profile:number[][],material:any,bevel?:number,segments?:number):any
  function light(ctx:ThemesContext,options?:{floor?:number,color?:string|number,span?:number,key?:number[],exposure?:number,fill?:number,sweep?:boolean}):{sun:any,rim:any,ground:any}
  function mark(parent:any,embeddedUrl:string,width:number,height:number,geometry?:any):Promise<any>
  function clearance(camera:any,product:any,margin?:number):number
  function cyclorama(span:number):any
  function wrap(parent:any,url:string,radius:number,width:number,height:number,angle?:number):Promise<any>
  function surface(name:"metal"|"glass"|"lacquer"|"rubber"|"ceramic",options?:Record<string,unknown>):any
  function grains<T>(count:number,geometry:any,material:any,seed:(i:number)=>T,pose:(object:any,seed:T,time:number,i:number)=>void):{mesh:any,sample:(seconds:number)=>void}
  type Timing = Pick<StageSettings,'fps'|'frames'>
  type Cadence = {ended:boolean;elapsed:number;duration:number;presented:number;missing:number[][];longestGap:number;onTime:boolean;samples:number[][];creativeReview:'unverified'}
  function cadence(settings:Timing,samples:number[][],elapsed:number,ended:boolean):Cadence
  type Playback = Cadence & {muted:boolean;dropped?:number;pictureError:string|null;picture:{frame:number;delta:{change:number;center:number[]|null}|null}[]}
  function watchFile(movie:Blob,settings:Timing,options?:{signal?:AbortSignal;muted?:boolean}):Promise<Playback>
  function watch(video:HTMLVideoElement,settings:Timing,options?:{signal?:AbortSignal;pixels?:boolean}):Promise<Playback>
  type FloorReport={floorY:number|null;floor:{frame:number;below:number;crossing:number;meshes:number}[]}
  function floorCheck(player:ThemesPlayer|ThemesCanvasPlayer,settings:Pick<StageSettings,'frames'|'shots'>):FloorReport
  function review(player:ThemesPlayer|ThemesCanvasPlayer,settings:Timing,receive:(page:{start:number;end:number;changes:(number|null)[];image:string})=>unknown,options?:{signal?:AbortSignal;muted?:boolean}):Promise<FloorReport & {movie:Blob;playback:Playback;changes:(number|null)[]}>
  function inspect(player:ThemesPlayer|ThemesCanvasPlayer,settings:Timing,options?:{start?:number;end?:number;signal?:AbortSignal}):AsyncGenerator<{start:number;end:number;changes:(number|null)[];image:string}>
}

declare namespace ThemesFilm {
  type FilmPlayer = ThemesPlayer|ThemesCanvasPlayer
  type FilmSettings = Timing & Pick<StageSettings,'shots'>
  type LiveFrame = {frame:number;seconds:number;picture:ImageData}
  type ScreenOptions = {signal?:AbortSignal;muted?:boolean;video?:HTMLVideoElement;onFrame?:(frame:LiveFrame)=>void}
  type Sheet = {start:number;end:number;image:string}
  type Screening = {movieDigest:string;detail:string;playback:Playback;recovered:number[]}
  type Take = FilmSettings & Screening & FloorReport & {images:Sheet[];movie:Blob;changes:(number|null)[]}
  type Note = {frame:number;evidence:string}
  type Finding = {id:string;frame:number;problem:string;repair:string;retest:string}
  type Critique = {
    movieDigest:string;concept:string;motion:string;staging:string;materials:string;brand:string;pacing:string
    observations:Note[]; joins:(Note & {feature:string})[]; findings:Finding[]; rechecks:(Note & {id:string;fixed:boolean})[]
  }
  type Receipt = {mode:'images';movieDigest:string;pages:number} |
    {mode:'movie';movieDigest:string;reviewer:string;start:number;end:number;rate:number;audio:boolean;interrupted:boolean}
  type Coverage = 'frames-only'|'timed-receipt'|'unverified'
  type Status = 'needs-revision'|'revise'|'provisional'|'ready-for-signoff'
  type ReviewRecord = Timing & {index:number;movieDigest:string;priorDigest:string|null;report:Critique;receipt:Receipt;coverage:Coverage;status:Status;playbackComplete:boolean}
  type ReviewResult = {history:ReviewRecord[];status:Status}
  type Scene = {player:FilmPlayer;settings:FilmSettings}
  type Request = {index:number;take:Take;previous?:ReviewRecord;prompt:string;signal?:AbortSignal}
  type Reviewer = (request:Request)=>Promise<{report:Critique;receipt:Receipt}>
  type Options = {
    brief:string;signal?:AbortSignal;maxRevisions?:number;sound?:boolean
    save:(record:ReviewRecord,take:Take)=>void|Promise<void>
    revise?:(args:{record:ReviewRecord;take:Take;signal?:AbortSignal})=>Promise<Scene|void>
  }
  type Session = {frame?:(value:LiveFrame)=>void;critique:Reviewer;close?:()=>void|Promise<void>}
  type Client = {open:(request:Timing & {movie:Blob;movieDigest:string;index:number;signal?:AbortSignal})=>Promise<Session>}
  function directFilm(options:Options & Scene & {client:Client}):Promise<ReviewResult>
  function reviewLoop(options:Options & {capture:(args:{index:number;change?:Scene;signal?:AbortSignal})=>Promise<Take>;reviewer:Reviewer}):Promise<ReviewResult>
  function mountReview(root:HTMLElement,player:FilmPlayer,settings:FilmSettings):void
  function movieHash(movie:Blob):Promise<string>
  function screenMovie(movie:Blob,settings:FilmSettings,receive:(page:Sheet)=>unknown,options?:ScreenOptions):Promise<Screening>
  function captureTake(player:FilmPlayer,settings:FilmSettings,options?:ScreenOptions):Promise<Take>
  function reviewBrief(take:Take,previous:ReviewRecord|undefined,brief:string):string
  function reviewCoverage(take:Take,receipt:Receipt,sound?:boolean):Coverage
  function validateCritique(take:Take,report:Critique,previous?:ReviewRecord):void
}
