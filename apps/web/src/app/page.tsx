import Link from "@/components/link";
import { ArrowRight } from "@/components/icons";
import { FirmwareCode, HomeTiles } from "@/components/home-tiles";
import { LiveDevice } from "@/components/live-device";
import { PostGrid } from "@/components/post-card";
import { listPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

const PANEL = { w: 1024, h: 600 };

export default async function Home() {
  const posts = await listPosts({ sort: "trending", limit: 3 });

  return (
    <>
      <section className="wrap pb-24 pt-16 text-center sm:pb-32 sm:pt-24">
        <h1 className="t-hero mx-auto max-w-[15ch]">Design it here. See it there.</h1>
        <p className="t-lead mx-auto mt-5 max-w-[30rem]">Screens for any display, designed on real LVGL and ready for your firmware.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/editor" className="btn btn-primary btn-lg">Open the editor</a>
          <Link href="/community" className="btn btn-link btn-lg inline-flex items-center gap-1">Explore projects <ArrowRight size={17} /></Link>
        </div>
        <div className="settle mx-auto mt-14 max-w-[900px] sm:mt-20">
          <LiveDevice board={PANEL} template="home" picture="/home/home.webp" width="100%" />
        </div>
        <p className="mt-8 text-[14px] text-mist">Real LVGL, right in your browser. Tap the screen.</p>
      </section>

      <div className="wrap pb-24 sm:pb-32"><HomeTiles /></div>

      <section className="section-dark py-24 sm:py-32">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <div data-reveal>
            <h2 className="t-display max-w-[14ch]">Your screen. Your firmware.</h2>
            <p className="t-lead mt-5 max-w-md !text-[#A1A1A6]">Name an action on any button. Epixo writes the hook, and you write one function. New exports never touch your code.</p>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-[#F5F5F7]">LVGL C, MicroPython, LVGL XML and ESPHome. Every format is tested before each release.</p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[17px] text-[#2997FF]">
              <Link href="/docs/firmware" className="inline-flex items-center gap-1 hover:underline">Connect your firmware <ArrowRight size={16} /></Link>
              <Link href="/docs/verification" className="inline-flex items-center gap-1 hover:underline">How we test <ArrowRight size={16} /></Link>
            </div>
          </div>
          <div data-reveal style={{ "--i": 1 } as React.CSSProperties}><FirmwareCode /></div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="wrap pb-8 pt-24 sm:pt-32">
          <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
            <h2 className="t-display">Made by makers.</h2>
            <Link href="/community" className="btn-link btn inline-flex items-center gap-1 text-[17px]">See all <ArrowRight size={16} /></Link>
          </div>
          <div className="mt-10">
            <PostGrid posts={posts} />
          </div>
        </section>
      )}

      <section className="wrap pt-24 text-center sm:pt-32" data-reveal>
        <h2 className="t-display mx-auto max-w-[16ch]">Your next screen starts here.</h2>
        <p className="t-lead mx-auto mt-4 max-w-md">Free, in your browser, nothing to install.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/editor" className="btn btn-primary btn-lg">Open the editor</a>
          <Link href="/docs/getting-started" className="btn btn-quiet btn-lg">Five-minute guide</Link>
        </div>
      </section>
    </>
  );
}
