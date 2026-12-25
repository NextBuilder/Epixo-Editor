"use client";

import { useEffect, useRef, useState } from "react";
import { Device, deviceWidth } from "./device";
import { openedProject, renderStill } from "@/lib/lvgl";

type Project = { cur?: string; board: { round?: boolean }; screens: { id: string; name: string }[] };

function Screen({ project, n }: { project: Project; n: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { renderStill(cv.current!, project, n).catch(() => {}); }, [project, n]);
  return <canvas ref={cv} className="scale-in block size-full" role="img" aria-label={project.screens[n].name} />;
}

// Draws every screen of a shared project in the browser, so no picture of it is stored anywhere.
export function LinkedScreens({ link, w, h, round }: { link: string; w: number; h: number; round: boolean }) {
  const [project, setProject] = useState<Project | null>(null);
  const [n, setN] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch(`/api/links/${link}`, { cache: "no-store" }).then(async r => { const p = r.ok ? ((await openedProject(await r.json())) as Project | null) : null; if (!p) throw new Error(); setProject(p); }).catch(() => setFailed(true));
  }, [link]);
  const circle = project ? !!project.board.round : round;
  return (
    <>
      <div className="stage flex min-h-[360px] items-center justify-center rounded-[28px] px-6 py-14 sm:min-h-[480px] sm:px-14">
        {failed ? <p className="text-[15px] text-mist">This project could not be shown.</p> : (
          <Device w={w} h={h} round={circle} width={`min(${deviceWidth(w, h, circle)}, 860px)`}>
            {project ? <Screen key={n} project={project} n={n} /> : <span className="shimmer-dark absolute inset-0" aria-hidden />}
          </Device>
        )}
      </div>
      {project && project.screens.length > 1 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Screens">
          {project.screens.map((s, i) => <button key={s.id} role="tab" aria-selected={i === n} className="chip" data-on={i === n} onClick={() => setN(i)}>{s.name}</button>)}
        </div>
      )}
    </>
  );
}
