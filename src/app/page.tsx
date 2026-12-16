import Link from "next/link";
import { ArrowUpRight, ArrowRight, Search } from "lucide-react";
export default function Home() {
  return (
    <main className="album">
      <nav className="mast">
        <Link className="word" href="/">
          LV <i>Forever</i>
        </Link>
        <div>
          <Link href="/memoriais">Memorials</Link>
          <Link href="/agencias">For agencies</Link>
        </div>
        <div>
          <Link href="/explorar" aria-label="Search">
            <Search size={20} />
          </Link>
          <Link className="outline" href="/auth">
            Sign in
          </Link>
        </div>
      </nav>
      <section className="cover">
        <div className="intro">
          <span className="overline">The family archive</span>
          <h1>
            A life in
            <br />
            <em>full colour.</em>
          </h1>
          <p>
            Keep the stories, photographs and little details that made them who
            they were. Bring the family together, one memory at a time.
          </p>
          <div className="actions">
            <Link href="/memoriais/novo" className="btn">
              Create a memorial <ArrowRight size={17} />
            </Link>
            <Link className="under" href="/explorar">
              Find someone
            </Link>
          </div>
        </div>
        <figure>
          <img
            src="/summer.webp"
            alt="A mother and daughter laughing together by the sea"
          />
          <figcaption>
            <i>Summer by the sea</i>
            <span>01 &nbsp; / &nbsp; Family albums</span>
          </figcaption>
        </figure>
      </section>
      <section className="chapters">
        {[
          [
            "01",
            "Life stories",
            "Read the stories that friends and family have shared.",
            "/feed",
          ],
          [
            "02",
            "Family ties",
            "Open a memorial and follow the family links across generations.",
            "/memoriais",
          ],
          [
            "03",
            "Photographs",
            "Create a memorial to gather favourite photographs in one place.",
            "/memoriais/novo",
          ],
        ].map(([n, title, desc, path]) => (
          <Link key={n} href={path}>
            <span className="overline">{n}</span>
            <h2>
              {title}
              <ArrowUpRight size={22} strokeWidth={1.4} />
            </h2>
            <p>{desc}</p>
          </Link>
        ))}
      </section>
      <footer>
        © LV Forever <Link href="/agencias">For agencies</Link>
      </footer>
    </main>
  );
}
