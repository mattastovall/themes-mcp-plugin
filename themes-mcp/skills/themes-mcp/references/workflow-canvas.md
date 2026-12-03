# Workflow canvas tools

Use `themes_canvas_list` and `themes_canvas_get` to find a saved canvas and inspect its graph and latest `runState`. Save edits with `themes_canvas_update`; a graph is owned by the authenticated user.

Before execution, call `themes_canvas_quote` for the selected node IDs. The tool includes all upstream dependencies and returns non-binding estimates. When it says runtime quote required, the exact cost is not known before the provider request. Do not claim an exact total from this response. Use the `updated_at` returned by get as `expectedUpdatedAt` on mutations and run calls; reload after a revision conflict.

Running and resuming model nodes can incur charges. Require explicit user authorization before `themes_canvas_run` or `themes_canvas_resume`. Select the intended output nodes; execution includes only those nodes and their upstream dependencies. Supply a fresh stable `runKey` for a new run and reuse that same key to resume its failed node. Run results are saved into the workflow graph as `runState`, so a later client can inspect the result or resume a failed node. Resume only a node explicitly marked `error`; completed upstream node results are retained by the executor where possible.

Current workflow execution is sequential. Model nodes use the authenticated MCP generation path and poll its saved request for media before feeding downstream nodes. For finishing, connect the image or video port of an owned generation to an `upscale` node. The MCP applies deterministic Lanczos scaling locally and saves a new owned generation. It costs no provider credits. The background-remove node still requires the web editor. Outputs record the node executor's result; inspect the returned node states and generation records before claiming delivery.
