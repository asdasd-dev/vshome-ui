// @vitest-environment node
// @ts-expect-error — scripts/fanout.mjs обычный node-модуль без типов
import { fanout, summary, taskId } from "../scripts/fanout.mjs";

const consumer = (name: string) => ({ name, repo: `asdasd-dev/${name}`, path: `/home/v/${name}`, remote: "github", base: "main", web: "web", test: "npm test", build: "npm run build" });

function fakes({ red = [] as string[], dupFirst = false, failCmd = [] as string[], clean = false, failClose = false } = {}) {
  const cmds: string[] = [];
  const tasks: string[][] = [];
  let next = 300;
  let dup = dupFirst;
  const sh = async (cmd: string, cwd: string) => {
    cmds.push(`${cwd} $ ${cmd}`);
    if (red.some((n) => cwd.includes(`/${n}-ui-`)) && cmd === "npm test") return { code: 1, out: "FAIL Board.test.tsx\nexpected 1 got 2" };
    if (failCmd.some((p) => cmd.startsWith(p))) return { code: 1, out: `boom: ${cmd}` };
    if (cmd === "git status --porcelain") return { code: 0, out: clean ? "" : " M package.json\n" };
    if (cmd.startsWith("gh pr create")) return { code: 0, out: "https://github.com/x/y/pull/7" };
    return { code: 0, out: "" };
  };
  const task = async (args: string[]) => {
    tasks.push(args);
    if (args[0] === "create" && dup) { dup = false; return { code: 3, out: '{"created":false,"similar":[{"id":250,"key":"T-250"}]}' }; }
    if (args[0] === "create") { next += 1; return { code: 0, out: `{"created":true,"id":${next},"key":"T-${next}"}` }; }
    if (args[0] === "close" && failClose) return { code: 1, out: "nope" };
    return { code: 0, out: "{}" };
  };
  return { sh, task, cmds, tasks, log: () => {}, delay: async () => {} };
}

describe("fanout", () => {
  it("проверяет два сайта одновременно, третий ждёт свободного потока", async () => {
    const f = fakes();
    const started: string[] = [];
    const release: Array<() => void> = [];
    let waiting = true;
    const sh = async (cmd: string, cwd: string) => {
      if (cmd === "npm test" && waiting) {
        started.push(cwd);
        await new Promise<void>((resolve) => release.push(resolve));
      }
      return f.sh(cmd, cwd);
    };
    const running = fanout({ tag: "v0.2.0", consumers: [consumer("one"), consumer("two"), consumer("three")], ...f, sh });
    try {
      await vi.waitFor(() => expect(started).toHaveLength(2));
      expect(started.every((cwd) => !cwd.includes("/three-"))).toBe(true);
      release[1]!();
      await vi.waitFor(() => expect(started).toHaveLength(3));
    } finally {
      waiting = false;
      for (const done of release) done();
    }
    expect((await running).green).toEqual(["one", "two", "three"]);
  });
  it("мёржит номер созданного PR через штатный локальный CI-клиент", async () => {
    const f = fakes();
    await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(f.cmds.some((cmd) => /node .*scripts\/merge-pr\.mjs.* asdasd-dev\/personalai 7$/.test(cmd))).toBe(true);
    expect(f.cmds.some((cmd) => cmd.includes("gh pr merge"))).toBe(false);
  });
  it("не мёржит PR, если создание не вернуло его URL", async () => {
    const f = fakes();
    const sh = async (cmd: string, cwd: string) => cmd.startsWith("gh pr create") ? { code: 0, out: "unknown" } : f.sh(cmd, cwd);
    const result = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f, sh });
    expect(result.red).toEqual([{ name: "personalai", task: "T-301" }]);
    expect(f.cmds.some((cmd) => cmd.includes("scripts/merge-pr.mjs"))).toBe(false);
  });
  it("зелёный сайт: бамп, тесты и сборка до push, ветка раскатки, PR и автомёрж; задача раскатки закрыта", async () => {
    const f = fakes();
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(r).toEqual({ rollout: "T-301", green: ["personalai"], red: [] });
    const wt = "/home/v/personalai-ui-v0.2.0";
    const order = f.cmds.map((c) => c.replace(/^.* \$ /, ""));
    expect(order.indexOf("npm test")).toBeLessThan(order.findIndex((c) => c.startsWith("git push")));
    expect(f.cmds).toContain(`${wt}/web $ npm install --save-exact @vshome/ui@github:asdasd-dev/vshome-ui#v0.2.0`);
    expect(f.cmds.some((c) => c.includes("git push -q -u github T-301-ui-v0.2.0"))).toBe(true);
    expect(f.cmds.some((c) => c.startsWith(`${wt} $ node `) && c.includes("scripts/merge-pr.mjs"))).toBe(true);
    expect(f.cmds.some((c) => c.includes("git worktree remove"))).toBe(true);
    expect(f.cmds.some((c) => c.includes("--delete-branch"))).toBe(false);
    expect(f.cmds.some((c) => c.includes("git push -q github --delete T-301-ui-v0.2.0"))).toBe(true);
    expect(f.cmds).toContain(`/home/v/personalai $ git branch -D ui-v0.2.0-tmp`);
    expect(f.cmds).toContain(`/home/v/personalai $ git branch -D T-301-ui-v0.2.0`);
    expect(f.tasks.at(-1)).toEqual(expect.arrayContaining(["close", "--id", "T-301", "--as", "done"]));
  });
  it("красный сайт: задача на починку с логом, PR к ней, без мёржа; зелёные не блокирует", async () => {
    const f = fakes({ red: ["lenta-tracker"] });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("lenta-tracker"), consumer("personalai")], ...f });
    expect(r.green).toEqual(["personalai"]);
    expect(r.red).toEqual([{ name: "lenta-tracker", task: "T-302" }]);
    const fix = f.tasks.find((a) => a[0] === "create" && a.join(" ").includes("не собирается"))!;
    expect(fix).toEqual(expect.arrayContaining(["--title", "lenta-tracker: не собирается с @vshome/ui v0.2.0"]));
    expect(fix).not.toContain("--agent");
    expect(fix.join(" ")).toContain("expected 1 got 2");
    const body = fix[fix.indexOf("--body") + 1];
    expect(body).toContain("в PR, привязанном к этой задаче");
    expect(body).not.toContain("<ключ>");
    const lenta = f.cmds.filter((c) => c.startsWith("/home/v/lenta-tracker-ui-"));
    expect(lenta.some((c) => c.includes("git push -q -u github T-302-ui-v0.2.0"))).toBe(true);
    expect(lenta.some((c) => c.includes("gh pr merge"))).toBe(false);
  });
  it("лог в задаче на починку без цветовых кодов терминала", async () => {
    const f = fakes({ red: ["lenta-tracker"] });
    const sh = async (cmd: string, cwd: string) => cmd === "npm test" && cwd.includes("/lenta-tracker-ui-")
      ? { code: 1, out: "\u001b[41m\u001b[1m FAIL \u001b[22m\u001b[49m Board.test.tsx\n\u001b[31mexpected 1 got 2\u001b[39m" }
      : f.sh(cmd, cwd);
    await fanout({ tag: "v0.2.0", consumers: [consumer("lenta-tracker")], ...f, sh });
    const fix = f.tasks.find((a) => a[0] === "create" && a.join(" ").includes("не собирается"))!;
    const body = fix[fix.indexOf("--body") + 1]!;
    expect(body).toContain(" FAIL  Board.test.tsx");
    expect(body).toContain("expected 1 got 2");
    expect(body).not.toMatch(/\u001b\[/);
  });

  it("похожая задача раскатки — повтор с --not-duplicate-of", async () => {
    const f = fakes({ dupFirst: true });
    await fanout({ tag: "v0.2.1", consumers: [consumer("personalai")], ...f });
    expect(f.tasks[1]).toEqual(expect.arrayContaining(["--not-duplicate-of", "250"]));
  });
  it("нет потребителей — ничего не делает", async () => {
    const f = fakes();
    expect(await fanout({ tag: "v0.2.0", consumers: [], ...f })).toEqual({ rollout: null, green: [], red: [] });
    expect(f.tasks).toEqual([]);
  });
  it("npm install упал: задача на починку с логом и без PR, красный с ключом; без коммита, push и PR", async () => {
    const f = fakes({ failCmd: ["npm install"] });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(r.red).toEqual([{ name: "personalai", task: "T-302" }]);
    const fix = f.tasks.find((a) => a[0] === "create" && a.join(" ").includes("не собирается"))!;
    const body = fix[fix.indexOf("--body") + 1];
    expect(body).toContain("boom: npm install --save-exact");
    expect(body).toContain("PR не открыт");
    expect(body).not.toContain("<ключ>");
    expect(f.cmds.some((c) => /git branch -m|git commit|git push|gh pr/.test(c))).toBe(false);
    expect(f.cmds.some((c) => c.includes("git worktree remove"))).toBe(true);
  });
  it("временный сбой установки: третья попытка успешна, без задачи на починку", async () => {
    const f = fakes();
    let attempts = 0;
    const pauses: number[] = [];
    const sh = async (cmd: string, cwd: string) => {
      if (cmd.startsWith("npm install") && ++attempts < 3) return { code: 1, out: "npm error ECONNRESET" };
      return f.sh(cmd, cwd);
    };
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f, sh,
      delay: async (ms: number) => { pauses.push(ms); } });
    expect(r.green).toEqual(["personalai"]);
    expect(attempts).toBe(3);
    expect(pauses).toHaveLength(2);
    expect(pauses.every((ms) => ms > 0)).toBe(true);
    expect(f.tasks.filter((a) => a[0] === "create")).toHaveLength(1);
  });
  it("постоянный сбой установки: три попытки, в задаче логи каждой попытки", async () => {
    const f = fakes();
    let attempts = 0;
    const sh = async (cmd: string, cwd: string) => {
      if (cmd.startsWith("npm install")) return { code: 1, out: `ECONNRESET connection-${++attempts}` };
      return f.sh(cmd, cwd);
    };
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f, sh });
    expect(r.red).toEqual([{ name: "personalai", task: "T-302" }]);
    expect(attempts).toBe(3);
    const fix = f.tasks.find((a) => a[0] === "create" && a.join(" ").includes("не собирается"))!;
    const body = fix[fix.indexOf("--body") + 1];
    for (const n of [1, 2, 3]) expect(body).toContain(`connection-${n}`);
    expect(body).toContain("3/3");
    expect(f.cmds.some((c) => /git commit|git push|gh pr/.test(c))).toBe(false);
  });
  it("повторный сбой на новой версии дописывает открытую задачу того же сайта", async () => {
    const f = fakes({ failCmd: ["npm install"] });
    const similar = [
      { id: 70, title: "personalai: не собирается с @vshome/ui v0.1.0", status: "done", domain: "personal-os" },
      { id: 71, title: "personalai-other: не собирается с @vshome/ui v0.1.0", status: "inbox", domain: "personal-os" },
    ];
    const task = async (args: string[]): Promise<{ code: number; out: string }> => {
      if (args[0] !== "create" || !args.join(" ").includes("не собирается")) return f.task(args);
      f.tasks.push(args);
      if (args.includes("--not-duplicate-of")) return { code: 0, out: '{"created":true,"id":302,"key":"T-302"}' };
      return { code: 3, out: `${JSON.stringify({ created: false, similar })}\nПохожие задачи уже есть.` };
    };
    const first = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f, task });
    expect(first.red).toEqual([{ name: "personalai", task: "T-302" }]);
    similar.push({ id: 302, title: "personalai: не собирается с @vshome/ui v0.2.0", status: "doing", domain: "personal-os" });
    f.tasks.length = 0;
    const second = await fanout({ tag: "v0.3.0", consumers: [consumer("personalai")], ...f, task });
    expect(second.red).toEqual([{ name: "personalai", task: "T-302" }]);
    const fix = f.tasks.filter((a) => a[0] === "create" && a.join(" ").includes("не собирается"));
    expect(fix).toHaveLength(1);
    expect(fix[0]).not.toContain("--not-duplicate-of");
    const comment = f.tasks.find((a) => a[0] === "comment")!;
    expect(comment).toEqual(expect.arrayContaining(["--id", "T-302", "--source", "fanout"]));
    expect(comment[comment.indexOf("--text") + 1]).toContain("v0.3.0");
    expect(comment[comment.indexOf("--text") + 1]).toContain("boom: npm install");
  });
  it("gh pr create упал после задачи на починку: красный с ключом починки", async () => {
    const f = fakes({ red: ["personalai"], failCmd: ["gh pr create"] });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(r.red).toEqual([{ name: "personalai", task: "T-302" }]);
    expect(f.cmds.some((c) => c.includes("gh pr merge"))).toBe(false);
  });
  it("зелёный, но gh pr merge упал: красный с ключом раскатки, задача не закрыта", async () => {
    const f = fakes({ failCmd: ["node "] });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(r.red).toEqual([{ name: "personalai", task: "T-301" }]);
    expect(f.tasks.some((a) => a[0] === "close")).toBe(false);
    expect(summary("v0.2.0", r)).toContain("задача раскатки не закрыта");
  });
  it("мёрж первых сайтов не закрывает раскатку: задача многоэтапная до первого PR", async () => {
    const f = fakes();
    let before = 0;
    const sh = async (cmd: string, cwd: string) => {
      if (cmd.startsWith("gh pr create") && !before) before = f.tasks.length;
      return f.sh(cmd, cwd);
    };
    await fanout({ tag: "v0.2.0", consumers: [consumer("one"), consumer("two")], ...f, sh });
    const on = f.tasks.findIndex((a) => a.join(" ") === "multi-stage --id T-301 --source fanout --value on");
    expect(on).toBeGreaterThan(-1);
    expect(on).toBeLessThan(before);
    expect(f.tasks.some((a) => a.includes("off"))).toBe(false);
  });
  it("мёрж не удался: признак снят, чтобы последний PR сам закрыл раскатку", async () => {
    const f = fakes({ failCmd: ["node "] });
    await fanout({ tag: "v0.2.0", consumers: [consumer("one"), consumer("two")], ...f });
    expect(f.tasks.at(-1)).toEqual(["multi-stage", "--id", "T-301", "--source", "fanout", "--value", "off"]);
  });
  it("признак поставить не удалось — раскатка идёт дальше, сбой виден в логе", async () => {
    const f = fakes();
    const lines: string[] = [];
    const task = async (args: string[]) => args[0] === "multi-stage" ? { code: 1, out: "personalai 503" } : f.task(args);
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("one")], ...f, task, log: (l: string) => { lines.push(l); } });
    expect(r.green).toEqual(["one"]);
    expect(lines.join("\n")).toContain("personalai 503");
  });
  it("закрытие задачи не удалось во всех попытках: в сводке «не закрыта»", async () => {
    const f = fakes({ failClose: true });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(f.tasks.filter((a) => a[0] === "close")).toHaveLength(3);
    expect(f.tasks.at(-1)).toEqual(["multi-stage", "--id", "T-301", "--source", "fanout", "--value", "off"]);
    expect(summary("v0.2.0", r)).toContain("не закрыта");
  });
  it("после install нет изменений: сайт уже на теге, без коммита, push и PR", async () => {
    const f = fakes({ clean: true });
    const r = await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    expect(r.green).toEqual(["personalai"]);
    expect(f.cmds.some((c) => /git commit|git push|gh pr/.test(c))).toBe(false);
    expect(f.cmds.some((c) => c.includes("git worktree remove"))).toBe(true);
  });
  it("перед созданием worktree чистит хвосты прерванного запуска", async () => {
    const f = fakes();
    await fanout({ tag: "v0.2.0", consumers: [consumer("personalai")], ...f });
    const order = f.cmds.map((c) => c.replace(/^.* \$ /, ""));
    const add = order.findIndex((c) => c.startsWith("git worktree add"));
    expect(order.slice(0, add)).toEqual(expect.arrayContaining(["git worktree prune", "git branch -D ui-v0.2.0-tmp"]));
  });
  it("taskId и сводка", () => {
    expect(taskId('{"created":true,"id":5,"key":"T-5"}\nT-5 · inbox')).toBe("T-5");
    expect(summary("v0.2.0", { rollout: "T-9", green: ["personalai"], red: [{ name: "lenta-tracker", task: "T-10" }] }))
      .toBe("раскатка v0.2.0 (T-9): обновлены personalai; красные: lenta-tracker → T-10");
    expect(summary("v0.2.0", { rollout: null, green: [], red: [] })).toBe("раскатка v0.2.0: потребителей нет");
  });
});
