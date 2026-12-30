"""Builds the Shortcuts that link Dawnkeep to the iPhone. Run on a Mac: `shortcuts sign` is macOS only."""
import plistlib, sys, pathlib
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
INPUT = {"Value": {"Type": "ExtensionInput"}, "WFSerializationType": "WFTextTokenAttachment"}
INPUT_TEXT = {"Value": {"string": "\ufffc", "attachmentsByRange": {"{0, 1}": {"Type": "ExtensionInput"}}}, "WFSerializationType": "WFTextTokenString"}
def act(name, **p): return {"WFWorkflowActionIdentifier": "is.workflow.actions." + name, "WFWorkflowActionParameters": p}
def save(name, actions, takes_text=True):
    plistlib.dump({"WFWorkflowActions": actions, "WFWorkflowClientVersion": "2607.0.5", "WFWorkflowMinimumClientVersion": 900, "WFWorkflowMinimumClientVersionString": "900",
        "WFWorkflowHasOutputFallback": False, "WFWorkflowHasShortcutInputVariables": takes_text, "WFWorkflowImportQuestions": [], "WFWorkflowTypes": [], "WFQuickActionSurfaces": [],
        "WFWorkflowIcon": {"WFWorkflowIconGlyphNumber": 59511, "WFWorkflowIconStartColor": 4251333119}, "WFWorkflowInputContentItemClasses": ["WFStringContentItem"], "WFWorkflowOutputContentItemClasses": []},
        open(out / f"{name}.shortcut", "wb"), fmt=plistlib.FMT_BINARY)
save("Dawnkeep Remind", [act("addnewreminder", WFCalendarItemTitle=INPUT_TEXT)])
