# Plugging the components into Banava

This is for a coding agent, or a person, who has not seen this library before. It says what to change in the Banava app so its agent builds with these components, why, in what order, and how to test it. Nothing in Banava has been changed yet.

Step 2 was compiled and run on a copy, with a script in place of the model. The rest was read from Banava's code and not tried, except the tap test change in step 6.

**Read against Banava commit `2b2dde3` (Dec 24, 2026).** Banava moves fast, so check first:

```
git diff --stat 2b2dde3 -- app/src/main/java/com/lightrunner/banava/agent app/src/main/java/com/lightrunner/banava/service/EditService.kt app/src/main/assets
```

No output means every line below still fits. Otherwise, try the diff in step 2 with `git apply --check`. Where it no longer applies, read how that part works now and keep the reason, not the line. Follow Banava's own `AGENTS.md`: read `docs/STATUS.md`, add a decision record, update `docs/PLAN.md`, and ask its owner before deploying anything.

## The idea

Today Banava's agent types every file of an app, so it can't add a ready one. The change is one new tool:

1. The first message lists the components and the sets, one line each.
2. The agent calls `ui_components` with the names it wants.
3. Banava writes their code into the app as `kit/ui.js` and answers with the usage notes only.
4. The agent writes the page with tags such as `<ui-sheet>`, and the data and logic in its own files.
5. Banava keeps `kit/ui.js` locked: the agent can't read, change or delete it, and never pays for it in tokens.

The rule behind it, in the owner's words: components "are not to be used as reference and then replicated by banava agent. as much copy and paste or plugging in we can do, the better."

## What to take from this repo

| File | What it is | Size |
| --- | --- | --- |
| `sets/<set>/pack.json` | One set in one file: shared code once, each component's own code, the theme, 9 palettes | drift 201 KB, 44 KB compressed; etch 194 KB, 43 KB compressed; fold 231 KB, 53 KB compressed; inlay 208 KB, 46 KB compressed |
| `spec/agent.json` | What the model reads: `list` for the first message, `rules` and `notes` for the tool's answer | 27 KB, 9 KB compressed |
| `spec/colour.mjs` | For the picker in step 7 only: makes colours from one the user picks | 7 KB |

Take nothing else. The first two are made by `node tests/check.mjs --stamp`, which also proves they are current. Don't edit them by hand.

A kit is made by joining text, with nothing to parse:

```
first line    /* Banava UI kit: drift 1.3.1: header button card */
+ pack.open
+ the code of each pack.parts entry that any chosen component lists in its uses, in pack order
+ the code of each chosen component, in pack order
+ pack.close
```

The same pack and names always give the same bytes, whatever order they were asked in. That is how Banava can tell its own file from a changed one: read the first line, make the kit again, compare. `spec/pack.mjs` does the same in JavaScript (`kit`, `kitHeader`).

A released version never changes. A fix gets a new version, so keep the packs that existing apps were built with: this repo keeps older ones only in its git history. Without the old pack, Banava can't recognise an old app's kit, and shows it to the agent as ordinary code.

## Do it in this order

Each step works on its own. Steps 1 to 5 are one pull request, behind a switch that is off.

### 1. The library on the phone

Copy the files into `app/src/main/assets/ui/`: `agent.json` and `<set>-<version>.json` for each pack. Read them through an interface, so a server can take over later without touching the agent:

```kotlin
class BundledUi(private val read: (String) -> String?, private val names: List<String>) : UiSource {
    override fun agent() = read("ui/agent.json")
    override fun packs() = names.mapNotNull { read("ui/$it.json") }   // newest version of each set first
}
```

Make one `UiKit` in `BanavaApplication`, lazily, next to `bridgeReference`.

### 2. The tool and the lock

Add `agent/UiKit.kt`:

```kotlin
package com.lightrunner.banava.agent

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.add
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray
import kotlinx.serialization.json.putJsonObject

/** Where the component library comes from: files bundled with Banava now, a server later. */
interface UiSource {
    /** The text of spec/agent.json, or null when there is no library. */
    fun agent(): String?
    /** The text of each set's pack.json, newest version of each set first. */
    fun packs(): List<String>
}

/** One version of one set (banava-ui's sets/<set>/pack.json). */
class UiPack(text: String) {
    private val json = Json.parseToJsonElement(text).jsonObject
    val set = json.text("set")
    val version = json.text("version")
    val look = json.text("look")
    private val parts = json.getValue("parts").jsonArray.map { it.jsonObject.text("name") to it.jsonObject.text("code") }
    private val components = json.getValue("components").jsonObject
    val names: Set<String> get() = components.keys

    init {
        require(json.getValue("format").jsonPrimitive.content == "1") { "A pack in a format this Banava doesn't know" }
    }

    /** The one file an app loads. The same names always give the same text, whatever their order. */
    fun kit(wanted: Collection<String>): String = buildString {
        val list = components.keys.filter { it in wanted }
        val uses = list.flatMap { name -> components.getValue(name).jsonObject.getValue("uses").jsonArray.map { it.jsonPrimitive.content } }.toSet()
        append("/* Banava UI kit: $set $version: ${list.joinToString(" ")} */\n").append(json.text("open"))
        for ((name, code) in parts) if (name in uses) append(code)
        for (name in list) append(components.getValue(name).jsonObject.text("code"))
        append(json.text("close"))
    }

    private fun JsonObject.text(key: String) = getValue(key).jsonPrimitive.content
}

/**
 * Ready components for generated apps. The model names them, Banava writes them into [PATH], and
 * the model gets only their usage notes. It never sees, sends or changes the code.
 */
class UiKit(source: UiSource) {
    private val agent = source.agent()?.let { Json.parseToJsonElement(it).jsonObject }
    private val packs = source.packs().map(::UiPack)
    private val newest = packs.distinctBy { it.set }

    class Header(val set: String, val version: String, val names: List<String>)
    class Result(val files: Map<String, String>?, val output: String)

    val ready get() = agent != null && packs.isNotEmpty()

    /**
     * The files Banava placed and nobody changed: the kit is made again from the pack it names and
     * must be the same to the letter. Anything else in kit/ is ordinary code, shown and editable, so
     * a shared app can't hide code there.
     */
    fun locked(files: Map<String, String>): Set<String> {
        val text = files[PATH] ?: return emptySet()
        val header = header(text) ?: return emptySet()
        val pack = packs.firstOrNull { it.set == header.set && it.version == header.version } ?: return emptySet()
        return if (pack.kit(header.names) == text) setOf(PATH) else emptySet()
    }

    /** For the first message, beside the other lists the model is given there. */
    fun listing(files: Map<String, String>): String? {
        if (!ready) return null
        val has = files[PATH]?.takeIf { locked(files).isNotEmpty() }?.let(::header)
        return buildString {
            append("Ready interface components. Before you write index.html, call $NAME with every one the app can use, and build the interface from them: they look better than new code and cost you nothing to write. Write your own only for what none of them does.\n")
            append(agent!!.getValue("list").jsonPrimitive.content)
            append("\nSets (one for the whole app):")
            for (pack in newest) append("\n- ").append(pack.set).append(": ").append(pack.look)
            if (has != null) append("\nThis app has ").append(has.set).append(": ").append(has.names.joinToString(", ")).append(". Call $NAME with a name again to read its note.")
        }
    }

    fun run(files: Map<String, String>, arguments: String): Result {
        val args = runCatching { Json.parseToJsonElement(arguments).jsonObject }.getOrNull()
        val names = (args?.get("names") as? JsonArray)?.mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.removePrefix("ui-") }.orEmpty()
        if (names.isEmpty()) return Result(null, "$NAME needs JSON like {\"set\": \"${newest.first().set}\", \"names\": [\"header\", \"button\"]}")
        if (PATH in files && locked(files).isEmpty()) return Result(null, "$PATH holds code that isn't Banava's. Move what the app needs to a file in js/, delete $PATH, then call $NAME again.")
        val has = files[PATH]?.let(::header)
        val set = (args!!["set"] as? JsonPrimitive)?.contentOrNull ?: has?.set ?: newest.first().set
        // An app keeps the version it was built with until it changes set.
        val pack = packs.firstOrNull { it.set == set && has?.set == set && it.version == has.version } ?: newest.firstOrNull { it.set == set }
            ?: return Result(null, "There is no set \"$set\". The sets are ${newest.joinToString { it.set }}.")
        val unknown = names.filter { it !in pack.names }
        if (unknown.isNotEmpty()) return Result(null, "There is no ${unknown.joinToString()}. The components are ${pack.names.joinToString()}.")
        val text = pack.kit(has?.names.orEmpty() + names)
        val notes = agent!!.getValue("notes").jsonObject
        return Result(
            files + (PATH to text),
            "Done: ${pack.set} is in $PATH with ${header(text)!!.names.joinToString()}.\n\n${agent.getValue("rules").jsonPrimitive.content}\n\n" +
                names.distinct().joinToString("\n\n") { notes.getValue(it).jsonPrimitive.content },
        )
    }

    /** Tags the app uses and its kit doesn't have; the browser would show nothing for them. */
    fun problems(files: Map<String, String>): List<String> {
        val has = files[PATH]?.let(::header)?.names.orEmpty().toSet()
        val own = files.filterKeys { it != PATH }.values.flatMap { text -> DEFINE.findAll(text).map { it.groupValues[1] } }.toSet()
        val used = files.filterKeys { it != PATH && (AppLayout.isHtml(it) || AppLayout.isJs(it)) }
            .flatMap { (path, text) -> TAG.findAll(if (AppLayout.isJs(path)) StructureCheck.stripJsComments(text) else text.replace(HTML_COMMENT, "")).map { it.groupValues[1] } }.distinct()
        val known = newest.flatMap { it.names }.toSet()
        val problems = used.filter { it !in has && it !in own }.map {
            if (it in known) "The app uses <ui-$it>, but its kit doesn't have it: call $NAME with \"$it\"" else "There is no component <ui-$it>; use one from the list, or your own tag without ui-"
        }
        val page = files[AppLayout.INDEX].orEmpty()
        val at = page.indexOf("src=\"$PATH\"")
        val order = when {
            has.isEmpty() -> null
            at < 0 -> "index.html doesn't load $PATH: put <script src=\"$PATH\"></script> in its <head>"
            // Modules and deferred scripts run after the page is read, so only the app's plain ones can come too early.
            PLAIN_SCRIPT.containsMatchIn(page.substring(0, page.lastIndexOf("<script", at))) -> "index.html loads another script before $PATH: move <script src=\"$PATH\"></script> above it"
            else -> null
        }
        return problems + listOfNotNull(order)
    }

    companion object {
        const val PATH = "kit/ui.js"
        const val NAME = "ui_components"
        private val HEADER = Regex("""^/\* Banava UI kit: ([a-z0-9-]+) (\d+\.\d+\.\d+): ([a-z0-9 -]+) \*/\n""")
        private val TAG = Regex("""(?:<|createElement\(\s*["'`])ui-([a-z][a-z-]*)""")
        private val HTML_COMMENT = Regex("""<!--[\s\S]*?-->""")
        private val PLAIN_SCRIPT = Regex("""<script(?![^>]*\s(?:type|defer|async)\b)[^>]*\ssrc=["'](?!https?:)""")
        private val DEFINE = Regex("""customElements\.define\(\s*["'`]ui-([a-z][a-z-]*)""")

        fun header(text: String): Header? = HEADER.find(text)?.destructured?.let { (set, version, names) -> Header(set, version, names.split(" ")) }

        const val DESCRIPTION =
            "Put ready components in the app, or add more to those it has. Banava writes their code to $PATH; you get how to use each one. Name all you expect to need in one call, in the same answer as spec.md."

        val PARAMETERS: JsonObject = buildJsonObject {
            put("type", "object")
            putJsonObject("properties") {
                putJsonObject("set") { put("type", "string"); put("description", "Leave it out to keep the app's set") }
                putJsonObject("names") { put("type", "array"); putJsonObject("items") { put("type", "string") } }
            }
            putJsonArray("required") { add("names") }
            put("additionalProperties", false)
        }
    }
}
```

Then connect it in `agent/AgentRunner.kt`. This is the whole change, as it was tried on a copy of `2b2dde3`:

```diff
--- a/app/src/main/java/com/lightrunner/banava/agent/AgentRunner.kt
+++ b/app/src/main/java/com/lightrunner/banava/agent/AgentRunner.kt
@@ -269,4 +269,6 @@
     /** For a companion (phase 6.6e): what the agent is told about its main app. */
     private val mainApp: String? = null,
+    /** Ready interface components ([UiKit]); null when they are switched off. An app that has a kit keeps it locked only when this is given. */
+    private val ui: UiKit? = null,
 ) {
     /** PATCH: apply_patch and edit. EDIT_ONLY: edit alone, for models that write broken patches (plan 2c, decision 0063). */
@@ -339,19 +341,23 @@
     /** [savedProbes]: the app's fixed probes (decision 0049), shown to the model and run at finish. */
     suspend fun edit(request: String, files: Map<String, String>, records: String? = null, cacheKey: String? = null, savedProbes: List<String> = emptyList(), attachments: List<String> = emptyList(), seenWarnings: List<String> = emptyList()): AgentOutcome {
-        val state = EditPrompt.start(request, files, records, limits.tinyAppChars, savedProbes)
+        val state = EditPrompt.start(request, own(files), records, limits.tinyAppChars, savedProbes)
         // The last item is the app block with the user's message; the mode line goes on top of it,
         // and the files go just before it, after the records, which are what stays cached.
         val history = state.history.dropLast(1) + listOfNotNull(
             opening(attachments, files),
-            Item.UserText(withMode((state.history.last() as Item.UserText).text)),
+            Item.UserText(withMode((state.history.last() as Item.UserText).text, files)),
         )
-        return runRequest(state.copy(history = history, attachments = attachments, seenWarnings = seenWarnings), cacheKey)
+        return runRequest(state.copy(files = files, startFiles = files, history = history, attachments = attachments, seenWarnings = seenWarnings), cacheKey)
     }
 
+    /** The app's files without the kit Banava placed: what the model is shown and what counts as its code. */
+    private fun own(files: Map<String, String>) = ui?.let { files - it.locked(files) } ?: files
+
     /** [text] with one line on top that says whether this is a Local or a Cloud app (decision 0044). */
-    private fun withMode(text: String): String = buildString {
+    private fun withMode(text: String, files: Map<String, String> = emptyMap()): String = buildString {
         append(if (cloudMode) MODE_CLOUD else MODE_LOCAL).append("\n\n")
         mainApp?.let { append(it).append("\n\n") }
         connect?.let { ConnectTool.listing(it.lists, it.linked) }?.let { append(it).append("\n\n") }
+        ui?.listing(files)?.let { append(it).append("\n\n") }
         if (!cloudMode && !localConversion.isNullOrBlank()) append(localConversion.trim()).append("\n\n")
         append(text)
@@ -409,8 +415,8 @@
         private var contentsList: ContentsList? = null
 
-        fun contents(): ContentsList {
-            if (contentsFor !== files) {
-                contentsList = ContentsBuilder.build(files)
-                contentsFor = files
+        fun contents(shown: Map<String, String>): ContentsList {
+            if (contentsFor != shown) {
+                contentsList = ContentsBuilder.build(shown)
+                contentsFor = shown
             }
             return contentsList!!
@@ -506,5 +512,5 @@
                     }
                 }
-                val response = waiting.ifEmpty {
+                val response: List<Item> = if (waiting.isNotEmpty()) waiting else {
                     effort = effortFor(r)
                     val answer = try {
@@ -596,4 +602,9 @@
                             else -> runFinish(r, call, changeFailed, failedPaths).also { finishedWith = it.second }.first
                         }
+                        UiKit.NAME -> if (ui == null) unknownTool(call) else {
+                            val placed = ui.run(r.files, call.arguments)
+                            placed.files?.let { r.files = it }
+                            if (placed.files == null) error(placed.output) else placed.output
+                        }
                         else -> unknownTool(call)
                     }
@@ -648,5 +659,6 @@
     private fun sectionsOnlyBlock(r: Run): String? =
         if (r.mode != RunState.Mode.EDIT) null else withMode(
-            EditPrompt.appBlock(r.request, r.startFiles, sectionsOnly = true, savedProbes = r.savedProbes, attached = r.attached.mapNotNull(PreAttach.Block::fromKey)),
+            EditPrompt.appBlock(r.request, own(r.startFiles), sectionsOnly = true, savedProbes = r.savedProbes, attached = r.attached.mapNotNull(PreAttach.Block::fromKey)),
+            r.startFiles,
         )
 
@@ -926,5 +938,5 @@
 
     private fun toolNames() = listOfNotNull(UPDATE_TODOS, BRIDGE_REFERENCE, READ, SEARCH, APPLY_PATCH.takeIf { editTool == EditTool.PATCH }, EDIT, RUN_CHECKS, FINISH) +
-        (if (fileTools) listOf(READ_FILE, APP_FILE) else emptyList()) + listOfNotNull(ConnectTool.NAME.takeIf { !connect?.lists.isNullOrEmpty() })
+        (if (fileTools) listOf(READ_FILE, APP_FILE) else emptyList()) + listOfNotNull(ConnectTool.NAME.takeIf { !connect?.lists.isNullOrEmpty() }, UiKit.NAME.takeIf { ui != null })
 
     private fun unknownTool(call: Item.ToolCall) = error("Unknown tool ${call.name}. The tools are ${toolNames().joinToString()}.")
@@ -945,4 +957,5 @@
     ) + fileToolSpecs() + listOfNotNull(
         ToolSpec.Function(ConnectTool.NAME, ConnectTool.DESCRIPTION, ConnectTool.PARAMETERS).takeIf { !connect?.lists.isNullOrEmpty() },
+        ToolSpec.Function(UiKit.NAME, UiKit.DESCRIPTION, UiKit.PARAMETERS).takeIf { ui != null },
     )
 
@@ -1020,5 +1033,6 @@
         val args = ReadTool.parse(call.arguments)
             ?: return error("read needs JSON like {\"path\": \"js/settings.js\", \"parts\": [\"renderList\", \"onReset\"]} or {\"path\": \"style.css\", \"start_line\": 1, \"end_line\": 80}")
-        return ReadTool.run(r.files, args, r.seen, r::contents)
+        if (args.path == UiKit.PATH && args.path !in own(r.files)) return error(KIT_LOCKED)
+        return ReadTool.run(own(r.files), args, r.seen) { r.contents(own(r.files)) }
     }
 
@@ -1026,5 +1040,5 @@
         val args = SearchTool.parse(call.arguments)
             ?: return error("search needs JSON like {\"query\": \"renderList\"} or {\"query\": \"on[A-Z]\\\\w+\", \"regex\": true, \"path\": \"js/\"}")
-        return SearchTool.run(r.files, args, r.seen)
+        return SearchTool.run(own(r.files), args, r.seen)
     }
 
@@ -1094,4 +1108,8 @@
             return error("Skipped: an earlier change to $it in this answer failed. Fix that one and send this again.")
         }
+        if (ui != null && UiKit.PATH in paths && (UiKit.PATH !in r.files || UiKit.PATH !in own(r.files))) {
+            failedPaths += paths
+            return error("$KIT_LOCKED Nothing was applied.")
+        }
         changes.firstOrNull { AppLayout.isAsset(it.path) }?.let {
             failedPaths += paths
@@ -1100,5 +1118,5 @@
         val problem = EditGuards.readFirst(readFirst, r.files, r.seen)?.let { refusal -> withUnreadLines(r, readFirst, refusal) } ?: try {
             val result = apply()
-            val size = result.files.filterKeys { !AppLayout.isAsset(it) }.values.sumOf { it.length }
+            val size = own(result.files).filterKeys { !AppLayout.isAsset(it) }.values.sumOf { it.length }
             // A reference to a file's bytes is only ever written by app_file.
             val reference = result.changed.firstOrNull { path -> result.files[path]?.let { AppAsset.decode(it.trim()) } != null }
@@ -1428,4 +1446,5 @@
         problems += StructureCheck.run(files)
         problems += StaticChecks.run(files, internet = true, cloud = cloudMode)
+        ui?.let { problems += it.problems(files) }
         problems += linkProblems(files)
         connect?.let { access ->
@@ -1499,4 +1518,6 @@
         const val MAX_TODOS = 6
         const val MAX_APP_CHARS = 400_000
+        private const val KIT_LOCKED =
+            "${UiKit.PATH} holds the ready components, which only ${UiKit.NAME} writes. Call it with a component's name to read how to use it. To change how one looks, style its tag or the theme variables in style.css."
         private const val ERROR = "Error:"
         private const val PROBE_LINES_GRACE = 2
```

What it does, in words:

- **The model's view:** `own(files)` leaves out a locked kit. The first message, the contents list, `read`, `search` and the 400,000 character limit all use it.
- **The lock:** `apply_patch`, `edit` and `finish`'s patch all go through `change()`, so one refusal there covers them.
- **The check:** `problems()` runs with the other checks. It names a component the app uses but doesn't have, and a script that loads before the kit. Without it the browser shows an empty space and says nothing.
- **Safety:** only a kit that matches the library to the letter is locked. A shared app that hides its own code in `kit/` gets no protection, and the agent sees that code.
- **The 50 files:** the kit counts as one. Leave that as it is, because the publishing rules count files too.

### 3. The switch and the start

- `ai/AiServices.kt`: a `readyComponents` preference beside `suggestConnections`, off by default.
- `ui/aisettings`: a `SwitchCard` for it beside "Suggest connecting apps". Show it in debug builds only, through a value in `AiSettingsState` that is off by default, so the saved screenshots don't change.
- `service/EditService.kt`, where it makes `AgentRunner(`: pass `ui = app.uiKit` when the switch is on, **or** when the app being changed already has `kit/ui.js`. Otherwise turning the switch off would show the kit to the agent in every app built with it.

### 4. Seeing `ui-` tags as controls

For an app over 12,000 characters the agent gets a list of controls and what each one runs, not the code. It only knows plain tags, so `<ui-button id="save">` is missing from it. In `Html` in `agent/contents/ContentsParsers.kt`:

- Add the tags people tap or fill in: `ui-button`, `ui-icon-button`, `ui-fab`, `ui-chip`, `ui-row`, `ui-card`, `ui-switch`, `ui-checkbox`, `ui-stepper`, `ui-segments`, `ui-radio`, `ui-tab-bar`, `ui-side-menu`, `ui-calendar` to `CONTROL_TAGS`.
- In `labelOf`, use the `label` attribute too. That is where a component has its words.
- Name `ui-sheet` and `ui-dialog` sections as `<dialog>` is named.

### 5. Numbers to compare

- `DiagnosticsRecord` in `agent/RequestMetrics.kt`: one more field, `components`: empty with the switch off, `none` when the agent was offered them and used none, or the set and version, such as `drift 1.3.1`. The Firestore rules take new fields up to 60 without a deploy.
- `firebase/hosting/admin/admin.js`: show it in a run's details and in the line under each run. That page needs a hosting deploy, which the owner decides. Until then the field is in the record in Firestore.

### 6. Small ones, worth doing

- **Tap test:** `assets/checks/smoke.js` taps a sheet's Close button before what is inside, so it misses the form. After it builds each round's list, `els`, add:

  ```js
  var last = function (el) { return el.matches('[data-ui-exit]') ? 1 : 0; };
  els.sort(function (a, b) { return last(a) - last(b); });
  ```

  The components mark every Close and Back with `data-ui-exit`. In the sample app the test then reached 13 controls in place of 10, the form and Save among them.
- **Changes screen:** `data/LineDiff.kt` would show the whole kit as added lines. For a locked kit, show one line that says which components were added.
- **The clock and the gesture line:** nothing to do for them. Banava draws them dark in light mode and light in dark mode (`AndroidSystemUi.kt`), and every set now keeps the page's colour behind them, Inlay too: its frame starts below the clock and ends above the gesture line. Don't give any set white status bar icons in light mode, as this guide once said for Inlay. Two things to know:
  - An app reaches behind the bars only with `viewport-fit=cover` in its viewport tag. Without it Banava pads the app, `--safe-top` is `0px`, and the padding is Banava's to colour. The page a build starts from should have it.
  - The marks follow the phone, not the app. An app with its own light and dark switch has to call `host.screen.setStatusBar`; `spec/start.md` tells the agent so.
- **`assets/agent/instructions.md`:** leave it alone at first. It is the cached start of every request, and the list in the first message already says to use components first.

### 7. Choosing a set and its colours, later

The owner wants people to choose the look of a new app before it is built: see each set, change its colours, and watch the sample change. The library has what that needs. The first six steps don't depend on it.

**The screen.** After the user has described a new app, offer "Choose a look", with a way to skip it. It has one live sample per set, side by side to swipe through, and it fills the screen. The colours go in one slim strip along the bottom: the palettes of the set in view in a row that scrolls, each with its two colours and its name, then "Your own colour". The owner asked for a strip in the gallery, because a panel hid the very things that changed. Give the sample's page the strip's height as `--safe-bottom`, and its tab bar, floating button and sheets keep clear of it. Light and dark follow the phone, with a switch to see the other.

Let the sample reach behind the clock and the gesture line, as the finished app will. When its switch shows the other mode than the phone's, turn the marks round with it, or they get lost.

**The sample** is a WebView with a page Banava makes: a kit of about ten components from the pack, and a short body such as the one in `gallery/scenes/practice.html`. Give each set the same body, so only the look differs. Keep one WebView and load the set in view, because several at once are slow on small phones.

**Recolouring** needs no new page. Put an empty `<style id="chosen">` in the sample and fill it:

```js
// a palette from the pack
document.getElementById("chosen").textContent = cssFor(pack.palettes[2]);
// a colour of the user's own, and an accent if they picked one
document.getElementById("chosen").textContent = cssFor(coloursFrom(pack.colours, "#1f4fd8", "#d08a3e"));
```

Both functions are in `spec/colour.mjs`. It is plain JavaScript that needs nothing else, so run it in that WebView, without its `export` words, and don't rewrite it in Kotlin. It changes a colour that would be hard to read, so show the user the result and not the colour they tapped. `gallery/site.mjs` does all of this for the gallery and is a working example.

**What is saved.** The set's name and the text `cssFor` returned. When the build starts:

- Banava writes that text into the new app as `kit/colours.css`. It comes after the kit, `<link rel="stylesheet" href="kit/colours.css">`, and wins because the kit's own theme has no weight.
- The first message lists only the chosen set and says: "The user chose this set and the colours in kit/colours.css. Load that file after kit/ui.js, use its variables, and set colours nowhere else." `spec/start.md` says the same, for later changes.
- `ui_components` uses the chosen set and refuses another one until the user asks for it.
- The file isn't locked like the kit: when the user says "make it green", the agent changes it. Let `problems()` report an app that has it and doesn't load it.
- With no choice made, there is no such file and everything works as in steps 1 to 6.

To change the look of an app that exists, open the same screen, make the kit again from the other set's pack with the names the app has, and write the new `kit/colours.css`. Tags and options are the same in every set, so the app's own code stays as it is.

**Test:** each palette of each set in light and dark, very light, very dark and very strong colours of the user's own, and an app built with a chosen look, whose `kit/colours.css` is still the same afterwards.

### 8. The private server, later

This repo is public for now, so its owner can look at the gallery. It goes private again once the library has grown. Until then nothing here is needed: Banava uses the packs bundled in step 1.

**Going private closes two doors.** Nobody can download from the repo any more without a GitHub sign-in, and GitHub takes the gallery website down: on GitHub Free, a published Pages site is unpublished when its repo becomes private ([GitHub's page on it](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)). So the server has to run before the switch, not after it. What was public stays known: copies and forks made until then remain.

**What it is.** Two small Cloudflare Workers, both made from this repo:

| Worker | Serves | Who gets in |
| --- | --- | --- |
| `banava-ui-packs` | the index and the packs, for the app | anyone signed in to Banava: it checks the Firebase token, as the AI proxy Worker in Banava's `cloudflare/ai-proxy/` does |
| `banava-ui-gallery` | the folder `gallery/site.mjs` makes | the owner and people they invite, by a [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) sign-in; it needs no code of its own |

They are two because the sign-ins differ: a phone sends a token, a person types an email address. Both keep their files as [static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), so there is no database.

**What the packs Worker answers:**

- `GET /v1/index.json`: the address of `agent.json`, and for each set its newest version, its look in one line, the pack's address and its SHA-256.
- `GET /v1/agent-<version>.json`: `spec/agent.json`.
- `GET /v1/packs/<set>-<version>.json`: never changes, so the phone keeps it for good. Every version ever released stays there, because apps built with it need it.
- Anything without a valid token gets 401. Set `run_worker_first`, or Cloudflare hands out the files without asking the Worker.

**What it costs.** On Cloudflare's free plan a Worker answers [100,000 requests a day](https://developers.cloudflare.com/workers/platform/limits/), across the whole account, so the AI proxy counts too. Past that, requests fail until midnight UTC, and the phone goes on with what it has. A phone asks for the index at most once a day and for a pack once per version, so this lasts a long time. Each request may use 10 ms of computing: check the token, then pass the file on without reading it. A file may be 25 MB, and there may be 20,000. (Read on Dec 24, 2026. Look again before you build.)

**In Banava**, swap `BundledUi` for a source that downloads, and keep the bundled copy as the fallback:

- Ask for the index at most once a day and when a build starts, and don't hold up a build for it: use what the phone has.
- Check a pack's SHA-256 before you use it.
- When an app's kit names a version the phone doesn't have, fetch that pack before the run starts.
- With many sets, let the server choose which few to list for a request. One set costs about 45 tokens in the list.

A pack is code that runs in people's apps. Publish packs only from this repo's `main`, and never load one from an address that an app or a message gives.

**Publishing.** After a merge: run the check, collect the packs, make the gallery, deploy both Workers. Don't build this on GitHub Actions, whose free minutes are limited once a repo is private. Cloudflare can build from a private GitHub repo itself, with [3,000 minutes a month](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/) on the free plan, or the owner runs one command on their computer. Older packs are only in this repo's git history, so collect them from there: for each set and version, the last `pack.json` on `main` that carries it. Compare each with what the server already has, and stop if a released version differs. The code goes in one new root folder, `server/`; add it to `ROOT` in `tests/check.mjs` and to the README.

**The order at the switch:**

1. The owner makes or picks the Cloudflare account and turns on Access.
2. Deploy both Workers while the repo is still public. Compare every pack with the repo's, and open the gallery on a phone.
3. Try the packs Worker without a token, with an expired one and with another project's. All three must get 401.
4. Release a Banava version that reads from the server, and wait until the people who matter have it. Older versions go on with their bundled packs.
5. Change `.github/workflows/gallery.yml`: take out publishing to Pages, or the job fails on every merge.
6. The owner makes the repo private.
7. Open the gallery and build an app once more, and replace the old gallery address wherever it is written down.

## What must not break

- With the switch off, and no kit in the app, a request is byte for byte what it was: no tool, no list. That keeps the prompt cache and makes the comparison fair.
- The new tool goes last in `tools()`, and the list goes in the first message, not in `instructions.md`. Both keep the shared start of the prompt the same.
- Apps without a kit, imported apps, remixes, publishing, Undo and Resume work as before. Files are saved by hash, so an unchanged kit is stored once.
- Banava's checks still run on the kit. They pass today, and a test should keep it so.
- The phone never loads component code from the network inside an app. The kit is a file of the app, like any other.

## Tests to write

These all passed on the copy (`2b2dde3`, answers from a script in place of a real model):

1. Kotlin makes the same kit as `spec/pack.mjs`, with the names in any order. Keep one kit made by Node as a test file.
2. An untouched kit is recognised. One changed letter, another version or added code is not.
3. A new app that calls the tool is saved, and its kit is the library's own.
4. No request to the model contains the kit's code.
5. `read`, `edit` and deleting `kit/ui.js` are refused, and `search` finds nothing in it.
6. Restyling a component from `style.css` is accepted.
7. A second call adds components and keeps the ones the app has.
8. A component that isn't in the kit, a `ui-` tag that doesn't exist, and a script before the kit are each named.
9. Code hidden in `kit/ui.js` is shown to the model.
10. With the switch off, nothing about components is sent.
11. Banava's text checks find nothing wrong in a kit of all 36, for every set.
12. The sample app loads, turns, passes the tap test and five probes with each set's kit. This ran in jsdom with Banava's own scripts and a stand-in for layout, not in a WebView.

## Then try it for real

No phone, no emulator and no real model has used this yet. `tests/behaviour.js` passes in desktop Chrome for every set; run it once in the phone's WebView first, as its first lines say. Build each of these twice on the same model, once with the switch off and once on, and delete the app in between:

1. "Make me a habit tracker with streaks, stats and a daily reminder"
2. "A shopping list with sections I can reorder and items I can tick off"
3. "Track my spending by category with a monthly chart"
4. "A workout timer with rounds and rest times"

Then make one change to each: "Add a settings screen where I can clear everything".

On `/admin`, compare output tokens, total time, model time, fix rounds and probe failures. Input tokens go up a little, because of the list and the notes. Look at each app in light and dark, open a sheet with the keyboard up, and press Back from a sheet and from an opened screen. **It is worth keeping if output tokens and total time drop without more fix rounds, and the apps look better side by side.**

## What was measured here

| | Before | Now |
| --- | --- | --- |
| Files to fetch for one set (Drift) | 36 components, a theme and 36 notes | 1, plus 1 shared by all sets |
| Download for one set, compressed | 249 KB | 45 KB |
| Files in an app | 2 | 1 |
| Attributes that quietly did nothing when set from a script, in each set | 15 of 128 | 0 |
| Controls Banava's tap test reaches in the sample app | 9 | 10, and 13 with step 6 |

A sample habit tracker with 22 of the components was written twice, by hand. Without them the agent would type 32,281 characters, with them 15,032. The kit it uses is 137 KB, 34 KB compressed, which the agent never sees. The list costs 2,225 characters in the first message and the notes for all 22 cost 14,227, once each.

Also tried and left out, because they didn't pay: shrinking the code (10% smaller, no faster to start), CSS worked out ahead of time (saves under 2 ms), and components that connect themselves to each other (3% less code to write, more rules to learn).
