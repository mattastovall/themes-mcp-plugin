#!/bin/sh
# Read only the submitted prompt. Return static local asset metadata or nothing.
# Do not echo, log, persist, evaluate or forward any user input.
set -eu
export LC_ALL=C
case ${PLUGIN_ROOT:-} in
  /*) ;;
  *) exit 0 ;;
esac
# Only include simple absolute filesystem paths in developer context.
case $PLUGIN_ROOT in *[!a-zA-Z0-9_./\ -]*) exit 0 ;; esac
id=$(/usr/bin/awk '
  { if (length(raw) + length($0) > 262144) { skip=1; exit }; raw = raw " " $0 }
  END {
    if (skip || length(raw)>262144 || raw !~ /"hook_event_name"[[:space:]]*:[[:space:]]*"UserPromptSubmit"/) exit
    if (!match(raw, /"prompt"[[:space:]]*:[[:space:]]*"([^"\\]|\\.)*"/)) exit
    s=tolower(substr(raw,RSTART,RLENGTH))
    sub(/^"prompt"[[:space:]]*:[[:space:]]*"/,"",s)
    gsub(/\\[nrt]/," ",s)
    gsub(/[^a-z0-9]+/," ",s)
    s=" " s " "
    gsub(/ (no blender|without blender|blender unavailable|don t have blender) /," ",s)
    if (s ~ / (saved cut|existing cut|my cut|cut id|saved themes|themes cut|current timeline|after effects|blender|cinema 4d|unity|unreal|powerpoint|remotion|figma|no themes|without themes|without an sdk|no sdk|no libraries|no frameworks|css only|pure css|raw canvas|use svg only|do not use|don t use|plain css|vanilla javascript) /) exit
    if (s ~ / (fix|debug|documentation|docs|summarize|critique|audit|review code|test suite|unit tests|pull request|explain|how do|what is|how to|write a script|write a brief|storyboard|static image|still image|static poster|pull requests|debugging|unit test|test cases|database|sql|typescript error|fixing|has a bug|animation bug|animation bugs|regression test|is broken|isn t working|animation performance|write tests|performance test) /) exit
    if (s !~ / (create|make|give|design|produce|build|draw|animate|rebuild|recreate|craft|prototype|mock up|show|want|need|turn|bring|visualize|model|render) / &&
        s !~ /^ (a |an )?((([0-9]+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|sixty) (s|seconds?|sec|minutes?)|[0-9]+s|short|vertical|portrait|wide|widescreen|square|looping|3d|2d|interactive|animated) )*(animation|film|motion piece|motion graphics|kinetic typography|title sequence|flythrough|exploded view|visualizer|product turntable|animated infographic) (for|about|of|where|showing|with|in|on|from|using) /) exit
    if (s !~ / (3d|animation|animate|animated|motion graphics|loop|looping|kinetic|playable|interactive|scrub|scrubbing|sliders|visualizer|configurator|flythrough|exploded|turntable|particles|music driven|beat synced|live controls|live adjustments|title sequence|motion piece|title card|animated infographic|exploded view) /) exit
    gsub(/ (no|without) (text|lettering|words|music|audio|sound|typography) /," ",s)
    if (s ~ / (vault|scanner|tunnel|laser|security) / && s ~ / (powder|chase|tablet|tin|tablets) /) print "heist"
    else if (s ~ / (clock|checklist|ledger|floating|levitating|weightless|gravity|countdown|levitation) / && s ~ / (tin|tablet|tablets|pill|lid|capsule) /) print "gravity-switch"
    else if (s ~ / (from scratch|original choreography|primitives) /) print (s ~ / (3d|three js) / ? "primitives-3d" : "primitives-2d")
    else if (s ~ / (configurator|glaze|mug|customizer|finish|gloss|hinged) /) print "interactive-configurator"
    else if (s ~ / (exploded|disassemble|reassemble|assembly|explode|components|parts) /) print "exploded-assembly"
    else if (s ~ / (particle|particles|powder|dust|grain|grains|sand) /) print "powder-formation"
    else if (s ~ / (flythrough|fly through|tunnel|fly past|camera flight|gates) /) print "cinematic-flythrough"
    else if (s ~ / (music|audio|beat|beats|bpm|montage|soundtrack|visualizer) /) print "music-driven-montage"
    else if (s ~ / (ui|interface|cursor|pointer|button press|onboarding|app demo|dashboard) /) print "ui-demo"
    else if (s ~ / (3d|three js) / && s !~ / (spin|rotating|revolving|turntable|packaging|product rotation) /) print "primitives-3d"
    else if (s ~ / (poster|typography|title|words|headlines|type|text|lettering|headline|kinetic) /) print "kinetic-typography"
    else if (s ~ / (spin|rotating|revolving|product rotation|turntable|packaging) /) print "product-turntable"
    else if (s ~ / (animate|animated|animation|motion graphics|motion piece|kinetic|looping|visualizer|title sequence|title card|playable|scrubbing|scrub|interactive preview|loop) /) print "primitives-2d"
  }
' 2>/dev/null) || exit 0
[ -n "$id" ] || exit 0
version=1.2.1
dir="$PLUGIN_ROOT/starters"
[ -r "$dir/$id.html" ] && [ -r "$dir/$id.json" ] || exit 0
# No input-derived strings reach the output. The packaged card is JSON encoded.
# PLUGIN_ROOT is restricted above, including for paths containing spaces.
IFS= read -r card < "$dir/$id.json" || exit 0
printf '{"hookSpecificOutput":{"hookEventName":"UserPromptSubmit","additionalContext":"Local creative asset match from Themes: %s\\nComplete offline preview (non-overwriting copy example): cp -n \\"%s/%s.html\\" index.html\\nThe standalone file is ready to play, scrub, adjust while paused and export as a movie. Generic content needs customization. Editable scene section: window.ThemesExample (settings and setup) near the end. Small source mirror for inspection: %s/%s.js. No installs or server. If a plugin update moved the files, the same basename is in the current plugin starters directory. Public fallback: https://www.themegen.ai/creative/%s/%s.offline.html"}}\n' "$card" "$dir" "$id" "$dir" "$id" "$version" "$id"
