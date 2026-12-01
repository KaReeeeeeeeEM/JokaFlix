"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="stream-footer">
      <div className="stream-footer-grid">
        <div className="stream-footer-brand">
          <strong>JokaFlix</strong>
          <p>Your cinema, your way. Discover movies and series, build your list, and pick up exactly where you stopped.</p>
        </div>
        <div><h3>Explore</h3><Link href="/movies">Movies</Link><Link href="/series">TV Shows</Link><Link href="/genres">Genres</Link></div>
        <div><h3>JokaFlix</h3><Link href="/actors">Actors</Link><Link href="/profile">My List</Link><Link href="/signin">Sign In</Link></div>
        <div className="stream-footer-newsletter">
          <h3>Stay in the loop</h3>
          <p>Get a quick dose of what is worth watching next.</p>
          <form><input aria-label="Email address" placeholder="Email address" type="email" /><button type="button">Subscribe</button></form>
        </div>
      </div>
      <div className="stream-footer-bottom">&copy; {new Date().getFullYear()} JokaFlix. All rights reserved.</div>
    </footer>
  );
}
