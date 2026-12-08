// A chain that `new` constructs, or that is a tag, keeps its brackets in a message where the source has a type around it.
const unseen = (0, eval)("(x) => x");
const o: any = unseen({ p: 1, f() { return { q: 2 }; } }), n: any = unseen(null);
const t = (f: () => unknown) => { try { f(); console.log("no error"); } catch (e: any) { console.log(e.name, JSON.stringify(e.message)); } };
t(() => new (o?.p as any)());
t(() => new (o?.p!)());
t(() => new (<any>o?.p)());
t(() => new (o?.p satisfies any)());
t(() => new (o?.f() as any)());
t(() => new ((n?.f().q as any).r)());
t(() => new ((o?.f().q)!.r)());
t(() => (o?.p as any)`x`);
t(() => (o?.p!)`x`);
t(() => (n?.f() as any)`x`);
