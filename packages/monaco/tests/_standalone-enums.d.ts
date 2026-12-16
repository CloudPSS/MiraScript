// 单独加载 Monaco 枚举，避免在 Node 中初始化依赖 DOM 的编辑器入口。
declare module 'monaco-editor/editor/common/standalone/standaloneEnums.js' {
    import type { languages } from 'monaco-editor';

    export const CompletionItemInsertTextRule: typeof languages.CompletionItemInsertTextRule;
    export const CompletionItemKind: typeof languages.CompletionItemKind;
    export const CompletionTriggerKind: typeof languages.CompletionTriggerKind;
    export const DocumentHighlightKind: typeof languages.DocumentHighlightKind;
    export const IndentAction: typeof languages.IndentAction;
    export const InlayHintKind: typeof languages.InlayHintKind;
    export const SignatureHelpTriggerKind: typeof languages.SignatureHelpTriggerKind;
    export const SymbolKind: typeof languages.SymbolKind;
}
