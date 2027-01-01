// One icon family for the whole site: Phosphor (MIT), drawn on a 256 grid with rounded joins, close to SF Symbols in feel.
// Components keep using simple names; weight follows the props: filled for selected states, bold for small emphasis.
// scripts/make-icons.mjs picks the three weights used here out of the package, which holds six of every icon.
import type { CSSProperties } from "react";
import * as shapes from "@/data/icons";

type Weight = "regular" | "bold" | "fill";
export type IconProps = { size?: number; strokeWidth?: number; fill?: string; weight?: Weight; className?: string; style?: CSSProperties; "aria-label"?: string };

function make([regular, bold, fill]: shapes.Shape) {
  function Icon({ size = 20, strokeWidth, fill: paint, weight, className, style, ...rest }: IconProps) {
    const w: Weight = weight ?? (paint && paint !== "none" ? "fill" : strokeWidth && strokeWidth >= 2.2 ? "bold" : "regular");
    return (
      <svg width={size} height={size} viewBox="0 0 256 256" fill="currentColor" className={className} style={style} aria-hidden={rest["aria-label"] ? undefined : true} {...rest}>
        <path d={w === "fill" ? fill : w === "bold" ? bold : regular} />
      </svg>
    );
  }
  return Icon;
}

export const Check = /* @__PURE__ */ make(shapes.Check);
export const Trash2 = /* @__PURE__ */ make(shapes.Trash);
export const X = /* @__PURE__ */ make(shapes.X);
export const Search = /* @__PURE__ */ make(shapes.MagnifyingGlass);
export const MessageCircle = /* @__PURE__ */ make(shapes.ChatCircle);
export const LayoutGrid = /* @__PURE__ */ make(shapes.SquaresFour);
export const Heart = /* @__PURE__ */ make(shapes.Heart);
export const Briefcase = /* @__PURE__ */ make(shapes.Briefcase);
export const Bookmark = /* @__PURE__ */ make(shapes.BookmarkSimple);
export const Wallet = /* @__PURE__ */ make(shapes.Wallet);
export const Sparkles = /* @__PURE__ */ make(shapes.Sparkle);
export const Repeat2 = /* @__PURE__ */ make(shapes.ArrowsClockwise);
export const LogOut = /* @__PURE__ */ make(shapes.SignOut);
export const Link2 = /* @__PURE__ */ make(shapes.LinkSimple);
export const ExternalLink = /* @__PURE__ */ make(shapes.ArrowSquareOut);
export const Download = /* @__PURE__ */ make(shapes.DownloadSimple);
export const Copy = /* @__PURE__ */ make(shapes.Copy);
export const Clock = /* @__PURE__ */ make(shapes.Clock);
export const ChevronLeft = /* @__PURE__ */ make(shapes.CaretLeft);
export const ChevronRight = /* @__PURE__ */ make(shapes.CaretRight);
export const Bell = /* @__PURE__ */ make(shapes.Bell);
export const Users = /* @__PURE__ */ make(shapes.UsersThree);
export const UserPlus = /* @__PURE__ */ make(shapes.UserPlus);
export const User = /* @__PURE__ */ make(shapes.UserCircle);
export const Usb = /* @__PURE__ */ make(shapes.Usb);
export const SunMoon = /* @__PURE__ */ make(shapes.CircleHalf);
export const Sun = /* @__PURE__ */ make(shapes.Sun);
export const Moon = /* @__PURE__ */ make(shapes.Moon);
export const Settings = /* @__PURE__ */ make(shapes.Gear);
export const Reply = /* @__PURE__ */ make(shapes.ArrowBendUpLeft);
export const Plus = /* @__PURE__ */ make(shapes.Plus);
export const PencilLine = /* @__PURE__ */ make(shapes.PencilSimple);
export const MoreHorizontal = /* @__PURE__ */ make(shapes.DotsThree);
export const MonitorSmartphone = /* @__PURE__ */ make(shapes.Devices);
export const Menu = /* @__PURE__ */ make(shapes.List);
export const MapPin = /* @__PURE__ */ make(shapes.MapPin);
export const Inbox = /* @__PURE__ */ make(shapes.Tray);
export const ImagePlus = /* @__PURE__ */ make(shapes.ImageSquare);
export const Flag = /* @__PURE__ */ make(shapes.Flag);
export const EyeOff = /* @__PURE__ */ make(shapes.EyeSlash);
export const Eye = /* @__PURE__ */ make(shapes.Eye);
export const Code = /* @__PURE__ */ make(shapes.Code);
export const Building2 = /* @__PURE__ */ make(shapes.Buildings);
export const ArrowUp = /* @__PURE__ */ make(shapes.ArrowUp);
export const ArrowRight = /* @__PURE__ */ make(shapes.ArrowRight);
export const Archive = /* @__PURE__ */ make(shapes.Archive);
export const Star = /* @__PURE__ */ make(shapes.Star);
export const Shield = /* @__PURE__ */ make(shapes.ShieldCheck);
export const Palette = /* @__PURE__ */ make(shapes.Palette);
export const Import = /* @__PURE__ */ make(shapes.UploadSimple);
export const Transfer = /* @__PURE__ */ make(shapes.PaperPlaneTilt);
export const Rocket = /* @__PURE__ */ make(shapes.RocketLaunch);
export const Medal = /* @__PURE__ */ make(shapes.Medal);
export const Trophy = /* @__PURE__ */ make(shapes.Trophy);
export const Crown = /* @__PURE__ */ make(shapes.Crown);
export const Megaphone = /* @__PURE__ */ make(shapes.Megaphone);
export const Chart = /* @__PURE__ */ make(shapes.ChartLineUp);
export const Database = /* @__PURE__ */ make(shapes.Database);
export const History = /* @__PURE__ */ make(shapes.ClockCounterClockwise);
export const Bolt = /* @__PURE__ */ make(shapes.Lightning);
export const Wrench = /* @__PURE__ */ make(shapes.Wrench);
export const Cap = /* @__PURE__ */ make(shapes.GraduationCap);
export const Sliders = /* @__PURE__ */ make(shapes.SlidersHorizontal);
export const Handshake = /* @__PURE__ */ make(shapes.Handshake);
export const Bug = /* @__PURE__ */ make(shapes.Bug);
export const Folder = /* @__PURE__ */ make(shapes.FolderSimple);
