import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <div className="wrap-narrow pt-12 sm:pt-16">
      <h1 className="t-title">Privacy</h1>
      <p className="t-lead mt-3">Plain-language summary of what Epixo stores and why.</p>
      <div className="prose-epx mt-10">
        <h2>What we store</h2>
        <ul>
          <li>Your name and profile picture from GitHub or Google, or just your name from Apple, and an account number that lets you sign in again. We never ask them for your email address.</li>
          <li>What you add to your profile, such as a bio, links and skills.</li>
          <li>Projects you save, posts you publish, their screen images, your likes, saved posts, comments and the makers you follow.</li>
          <li>The teams you are in, and the widgets you save to a library.</li>
          <li>When you ask a maker to work with you: the name, email address and message you write. Only that maker sees them.</li>
          <li>When you report a post: what you wrote, until the report is dealt with.</li>
          <li>The email address you give us for the Pro waiting list, used only to tell you when Pro opens.</li>
          <li>Your network address for up to a day, to stop spam and attacks. It is not linked to what you make.</li>
          <li>For each browser you sign in with: its type, your country and the first part of your network address, so a stranger using your account can be noticed. It goes when you sign out.</li>
          <li>A security log, for 90 days: refused sign-ins, wrong codes and too many requests, with a handle if we know it, the country and the first part of the network address.</li>
          <li>The days you used your account, for 90 days, and daily totals such as page visits that say nothing about who.</li>
          <li>When something breaks in your browser: the kind of fault and where in our code, counted for 90 days. Not who you are, what you were making or the full address.</li>
          <li>Encrypted backups of accounts and projects, kept for 30 days.</li>
        </ul>
        <h2>What we do not do</h2>
        <ul>
          <li>No advertising and no third-party trackers.</li>
          <li>We never sell your data.</li>
        </ul>
        <h2>Who sees your projects</h2>
        <p>Only you, until you share one. Publishing shows it to everyone. Sharing it with a team shows it to the people in that team, who also see your name and handle. A private link shows it to anyone who has the link, until you turn the link off. You can stop sharing at any time. If you leave a team, the projects you shared stay there and you keep a copy of each. If you transfer a project, it belongs to the other person once they accept, and we keep no record of the transfer.</p>
        <h2>Earlier versions</h2>
        <p>While you work we keep up to 20 earlier versions of each project, and up to 30 more that you name, so you can go back. Only people who can change the project see them. You can delete each one, and all of them go when you delete or transfer the project. What was in a deleted version is erased for good after about 30 days, like our backups.</p>
        <h2>Cookies</h2>
        <p>One cookie keeps you signed in, a second one only says that someone is signed in, so pages load faster for everyone else, and a short-lived one protects the sign-in step. Nothing else.</p>
        <h2>Deleting your data</h2>
        <p>Delete projects and unpublish posts from your dashboard at any time. In Settings you can download everything we keep about you as one file, with earlier versions listed by date. There you can also sign out of every device and delete your account. Deleting your account removes your profile, projects, posts, images, comments, requests, reports and connections straight away, and they are gone from our backups after 30 days. Projects you shared with a team stay with that team; stop sharing first if you do not want that.</p>
        <h2>AI connections</h2>
        <p>When you connect Claude, ChatGPT or another AI app, that app can read and change your Epixo projects through a private link. Epixo has no AI of its own and sends your work to no AI company; what your app does with it follows that app&apos;s own privacy terms. It cannot see your sign-in or other account details. We store only a fingerprint of the link, so not even we can read it back. Remove a connection at any time and its link stops working at once.</p>
      </div>
    </div>
  );
}
