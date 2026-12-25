import './types/global';

export = lazySizes;
declare var lazySizes: {
    /**
     * @type { LazySizesConfigPartial }
     */
    cfg: LazySizesConfigPartial;
    autoSizer: {
        _: () => void;
        checkElems: () => void;
        updateElem: (elem: Element, dataAttr: any, width?: number) => void;
    };
    loader: {
        _: () => void;
        checkElems: (isPriority?: any) => void;
        unveil: (elem: Element) => void;
        _aLSL: () => void;
    };
    init: () => void;
    uP: (el: any, full: any) => void;
    aC: (ele: Element, cls: string) => void;
    rC: (ele: Element, cls: string) => void;
    hC: (ele: Element, cls: string) => any;
    fire: (elem: Element, name: string, detail: any, noBubbles: boolean, noCancelable: boolean) => CustomEvent;
    gW: (elem: Element, parent: Element, width?: number) => number;
    rAF: {
        (fn: any, queue: any, ...args: any[]): void;
        _lsFlush: () => void;
    };
} & {
    noSupport?: true;
};
declare namespace lazySizes {
    export { LazySizesConfigPartial };
}
type LazySizesConfigPartial = import("./types/global").LazySizesConfigPartial;
