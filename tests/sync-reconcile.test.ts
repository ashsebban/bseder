import test from "node:test";
import assert from "node:assert/strict";
import { reconcile } from "../src/lib/sync-reconcile";
type Row = { id: string; done: boolean; name?: string };
const a: Row = { id: "a", done: false }, b: Row = { id: "b", done: false };
const A = { ...a, done: true }, B = { ...b, done: true };
const cases: [string, Row[], Row[], Row[], Row[], boolean][] = [
 ["remote deletion", [a], [a], [], [], false],
 ["local deletion", [a], [], [a], [], false],
 ["offline creation", [], [a], [], [a], false],
 ["independent records", [a,b], [A,b], [a,B], [A,B], false],
 ["identical edits", [a], [A], [A], [A], false],
 ["delete versus edit", [a], [], [A], [], true],
 ["offline undo", [A], [a], [A], [a], false],
 ["remote undo", [A], [A], [a], [a], false],
 ["property order", [a], [{done:false,id:"a"}], [A], [A], false],
 ["independent fields", [{...a,name:"x"}], [{...a,name:"y"}], [{...A,name:"x"}], [{...A,name:"y"}], false],
 ["conflicting names", [{...a,name:"x"}], [{...a,name:"y"}], [{...a,name:"z"}], [{...a,name:"y"}], true],
 ["both delete", [a], [], [], [], false],
 ["independent creation", [], [a], [b], [a,b], false],
 ["remove optional field", [{...a,name:"x"}], [a], [{...A,name:"x"}], [A], false],
 ["undefined optional field", [a], [{...a,name:undefined}], [A], [A], false],
 ["remote edit versus local deletion", [a], [], [A], [], true],
 ["local edit versus remote deletion", [a], [A], [], [A], true],
];
for (const [name,base,local,remote,rows,conflict] of cases) {
 test(name, () => assert.deepEqual(reconcile(base,local,remote), {rows,conflict}));
}
