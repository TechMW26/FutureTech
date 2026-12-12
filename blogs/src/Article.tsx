import { useEffect, useRef } from "react";
import illustration from "./inspection.svg";
import "@fontsource/arimo/latin-400.css";
import "@fontsource/arimo/latin-700.css";
import "@fontsource/gelasio/latin-400.css";
import "@fontsource/gelasio/latin-400-italic.css";
import "./article.css";

export default function Article() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = root.current!;
    const progress = page.querySelector<HTMLElement>("#progress")!;
    const links = Array.from(
      page.querySelectorAll<HTMLAnchorElement>("aside a"),
    );
    function update() {
      const end = page.offsetHeight - innerHeight;
      const y = -page.getBoundingClientRect().top;
      progress.style.width =
        Math.max(0, Math.min(100, (100 * y) / Math.max(end, 1))) + "%";
      let current =
        links
          .filter(
            (a) =>
              page.querySelector(a.hash)!.getBoundingClientRect().top < 120,
          )
          .pop() || links[0];
      if (y >= end - 2) current = links[links.length - 1];
      links.forEach((a) => {
        a.classList.toggle("active", a === current);
        if (a === current) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    const observer = new ResizeObserver(update);
    observer.observe(page);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <div id="top" className="mw-article" ref={root}>
      <div id="progress" aria-hidden="true" />
      <main>
        <section className="hero">
          <div>
            <a className="back" href="https://www.mwfuturetech.com/news-events">
              ←　News &amp; Events
            </a>
            <div className="meta">
              <b>News</b>
              <i></i>10 December 2026<i></i>3 min read
            </div>
            <h1>
              An uploaded file
              <br />
              should <em>earn its way</em>
              <br />
              into the application
            </h1>
            <p className="deck">
              Separate receiving, validating and releasing a file so an
              innocent-looking attachment does not become an unsafe public
              asset.
            </p>
            <div className="by">
              By <strong>MW Futuretech Editorial</strong>
            </div>
          </div>
          <img
            className="art"
            src={illustration}
            alt="A document passes through a blue glass inspection gate"
          />
        </section>
        <div className="reading">
          <aside>
            <small>In this article</small>
            <a href="#overview">Overview</a>
            <a href="#contract">The upload contract</a>
            <a href="#release">Receiving and releasing</a>
            <a href="#preview">Preview processing</a>
            <a href="#rejection">Rejected uploads</a>
          </aside>
          <article id="overview">
            <p>
              An enquiry form accepts a project brief. A content editor uploads
              a cover image. An employee attaches a document to a request. These
              interactions look similar on screen, but each introduces bytes
              supplied by someone outside the application’s trust boundary.
            </p>
            <p>
              The product decision is not simply which file picker to use. It is
              when an uploaded file becomes available, who can retrieve it and
              what the application is prepared to do with it.
            </p>
            <blockquote>
              A successful transfer should mean received, not automatically
              trusted.
            </blockquote>
            <h2 id="contract">Define the smallest useful contract</h2>
            <p>
              Start with the business need. If a form only requires a PDF brief,
              accepting arbitrary archives and executable formats adds risk
              without serving that need. Establish accepted formats, maximum
              size, required permissions and a retention period. Explain these
              restrictions before someone spends time uploading a large file.
            </p>
            <p>
              The{" "}
              <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html">
                OWASP File Upload Cheat Sheet
              </a>{" "}
              recommends multiple defensive controls rather than trusting a
              single filename or content-type check. Those signals can be
              misleading. Validation should examine what the file actually
              contains, use allowlists appropriate to the feature and avoid
              treating a browser-provided label as proof.
            </p>
            <h2 id="release">Keep receiving separate from releasing</h2>
            <p>
              Give each upload a state such as receiving, checking, ready or
              rejected. Store new content in a location that ordinary visitors
              cannot browse while checks are incomplete. A worker can perform
              the required validation and scanning before the file is released
              to the application.
            </p>
            <p>
              Use a server-generated storage name. Preserve a cleaned display
              filename separately if the interface needs it. This avoids giving
              a visitor control over storage paths and makes it easier to
              replace or remove an attachment without relying on its original
              name. Restrict access to the account or enquiry that owns the
              file, including preview and download endpoints.
            </p>
            <h2 id="preview">A preview is another processing step</h2>
            <p>
              Generating a thumbnail, extracting document text or unpacking an
              archive creates additional work and additional failure cases.
              Apply resource limits to processing, not only to the initial
              transfer. A small compressed file can require much more storage or
              memory after expansion. A preview service should have only the
              permissions it needs.
            </p>
            <p>
              For an image library, consider decoding and re-encoding accepted
              images through a maintained image processor, with pixel-dimension
              limits. Do not promise this makes every input safe. Keep the
              processor updated, handle failures explicitly and avoid returning
              raw internal error messages to a visitor.
            </p>
            <h2 id="rejection">Make rejected uploads recoverable</h2>
            <p>
              A rejection should identify the useful next step: choose a
              supported format, reduce the size or try again after a temporary
              processing failure. Preserve the rest of the form where
              appropriate. Do not make someone retype a project description
              because an attachment was rejected.
            </p>
            <p>
              Test renamed extensions, missing type information, excessive
              dimensions, repeated uploads and a request for another user’s
              attachment. Verify that rejected files are not publicly
              retrievable and that abandoned uploads eventually expire under the
              documented retention policy.
            </p>
            <p>
              These are implementation planning principles for{" "}
              <a href="https://www.mwfuturetech.com/services/web-application-development">
                web applications
              </a>
              , not a statement that every{" "}
              <a href="https://www.mwfuturetech.com/work">
                MW Futuretech project
              </a>{" "}
              currently accepts attachments. For a new project, decide whether
              attachments are necessary at all. Sometimes a plain enquiry is the
              clearest and smallest safe first release.
            </p>
          </article>
        </div>
      </main>
      <footer>
        <strong>© 2026 MW Futuretech</strong>
        <a href="https://www.mwfuturetech.com/contact">
          Let’s build what’s next ↗
        </a>
        <a href="https://www.mwfuturetech.com/privacy">Privacy policy</a>
        <a href="https://www.mwfuturetech.com/terms">Terms of use</a>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
