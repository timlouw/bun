// RUN: lower
// CHECK-LABEL: function {{*}}kind=Module
// CHECK: [[this]] = Undefined
// CHECK-NEXT: PutModuleVariable [[this]] variable=
// CHECK-LABEL: function {{*}}name="arrow"{{*}}kind=Arrow
// CHECK: [[inherited]] = Undefined
// CHECK-NEXT: Return [[inherited]]

// RUN(MAIN): lower
// MAIN-NOT: HasThis
// MAIN-NOT: captures=
// MAIN-NOT: ToThis

// `this` of a file with ES module syntax is `undefined`, as under `bun run` and as the language says, also in an arrow function.
export const top: unknown = this;

export const arrow = (): unknown => this;
