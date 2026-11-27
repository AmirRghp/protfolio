import type { ReactElement } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import FlatLanding from "./FlatLanding";
import { portfolioContent } from "@/data/content";
import { setDeviceSnapshotForTesting } from "@/core";

async function renderToHtmlAsync(element: ReactElement): Promise<string> {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  const html = await new Response(stream).text();
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

describe("FlatLanding component", () => {
  afterEach(() => {
    setDeviceSnapshotForTesting(null);
  });
  it("renders the sticky header with Re-enter button, logo, and glisse Glass backdrop", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("AG");
    expect(html).toContain("AI Engineer");
    expect(html).toContain("Re-enter");
    expect(html).toContain("ldNavGlass");
    expect(html).toContain("lg-glass");
    expect(html).toContain("--lg-blur:3px");
    expect(html).not.toContain("data-glisse-backdrop");
  });

  it("renders hero frame with looping ASCII room video and without featured card badge", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("<video");
    expect(html).toContain("ascii-room.webm");
    expect(html).toContain("ascii-room.webp");
    expect(html).toContain('aria-label="Nocturnal Room ASCII Loop"');
    expect(html).not.toContain("ldReelCap");
  });

  it("renders semantic h1 with owner name and full bio", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain('<main class="intro"');
    expect(html).toContain('id="name"');
    expect(html).toContain(portfolioContent.owner.name);
    expect(html).toContain(portfolioContent.owner.role);
    expect(html).toContain(portfolioContent.owner.headline.replaceAll("&", "&amp;"));
  });

  it("renders Hero CTA buttons with Glisse 'See my work' and ghost 'Get in Touch' scrolling to contact", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("See my work");
    expect(html).toContain("Get in Touch");
    expect(html).toContain('href="#ld-contact"');
    expect(html).not.toContain("Start a conversation");
  });

  it("renders capabilities strip with all 6 disciplines", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("Applied AI &amp; RAG");
    expect(html).toContain("Deep Learning &amp; PyTorch");
    expect(html).toContain("Computer Vision");
    expect(html).toContain("Autonomous Agents");
    expect(html).toContain("FastAPI &amp; MLOps");
    expect(html).toContain("Product Management");
  });

  it("renders the Selected Work header and infinite DomeGallery with all project cards", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain('id="ld-work"');
    expect(html).toContain("Selected Work");
    expect(html).toContain(
      'aria-label="Selected work infinite dome gallery — drag or use arrow keys to explore"',
    );
    expect(html).toContain("Drag to explore · Click any project card for stack &amp; details");

    for (const project of portfolioContent.projects) {
      expect(html).toContain(project.title);
    }
  });

  it("renders experience, education, and footer with Enter The Room button", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    for (const exp of portfolioContent.owner.experience) {
      expect(html).toContain(exp.company);
      if (exp.title) expect(html).toContain(exp.title);
      expect(html).toContain(exp.period);
    }

    for (const edu of portfolioContent.owner.education) {
      expect(html).toContain(edu.institution);
      expect(html).toContain(edu.degree);
    }

    expect(html).toContain("Enter The Room");
    expect(html).toContain(portfolioContent.owner.email);
    expect(html).toContain(portfolioContent.owner.githubUrl);
    expect(html).toContain("AMIRREZA GHOLIPOUR");
    expect(html).toContain("BACK TO TOP");
    expect(html).toContain("role=\"presentation\"");
  });

  it("renders key metrics in the numbers section with data-count for numeric metrics", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain('data-count="9"');
    expect(html).toContain("M.Sc.");
    expect(html).toContain("Babol, IR");
    expect(html).toContain("BASED");
    expect(html).toContain("UTC+3:30");
    expect(html).toContain("INTERNATIONAL");
    expect(html).toContain("OPEN");
    expect(html).toContain("RELOCATE OR REMOTE");
    expect(html).toContain("MUST · 2024–Present");
  });

  it("renders About Me kicker and updated statement text", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("About Me");
    expect(html).toContain("First and foremost, I thrive on challenging and distinctive engineering work.");
    expect(html).toContain("Beyond continuous learning, collaborative teamwork is my favorite part of engineering");
  });

  it("renders Tech Stack section between experience and contact with filter tabs and technology chips", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain('id="ld-techstack"');
    expect(html).toContain("Stacks");
    expect(html).toContain("Tech Stack");
    expect(html).toContain("( select tab to filter )");
    expect(html).toContain("Languages");
    expect(html).toContain("Frontend");
    expect(html).toContain("Backend");
    expect(html).toContain("Databases");
    expect(html).toContain("DevOps &amp; Cloud");
    expect(html).toContain("Data &amp; AI");
    expect(html).toContain("PyTorch");
    expect(html).toContain("LangChain");
    expect(html).toContain("Docker");
    expect(html).toContain("React");
    expect(html).toContain('href="#ld-techstack"');
  });

  it("renders Github Activity section between tech stack and contact with 3D skyline canvas and replay button", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain('id="ld-activity"');
    expect(html).toContain("Activity");
    expect(html).toContain("Github Activity");
    expect(html).toContain("( 3D skyline of contributions )");
    expect(html).toContain('aria-label="GitHub contribution 3D skyline');
    expect(html).toContain("Replay");
    expect(html).toContain('href="#ld-activity"');

    // Verify ordering in HTML: ld-techstack appears before ld-activity, which appears before ld-contact
    const techIdx = html.indexOf('id="ld-techstack"');
    const actIdx = html.indexOf('id="ld-activity"');
    const contactIdx = html.indexOf('id="ld-contact"');
    expect(techIdx).toBeGreaterThan(-1);
    expect(actIdx).toBeGreaterThan(techIdx);
    expect(contactIdx).toBeGreaterThan(actIdx);
  });

  it("renders with clean styles without lingering opacity: 0 on ldPage container", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).not.toContain('style="opacity: 0;"');
    expect(html).toContain("ldPage");
    expect(html).toContain("ldHero");
  });

  it("renders the interactive LiquidGrid background container when open", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("ldBackground");
    expect(html).toContain("<canvas");
  });

  it("does not render the LiquidGrid background container when closed", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={false} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).not.toContain("ldBackground");
  });

  it("renders the unified live-video portal with transition image backing and digital scanline overlay inside the hero reel", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding isOpen={true} snapshotCanvas={null} onReenter={() => {}} />,
    );

    expect(html).toContain("ldTransitionImg");
    expect(html).toContain("ascii-room.webp");
    expect(html).toContain("ldReelVideo");
    expect(html).toContain("ldPortalFx");
    expect(html).toContain("ldMatrixGrid");
    expect(html).toContain("ldScanCrest");
  });

  it("suppresses room re-entry buttons and provides Get in Touch pill when allowRoomEntry is false", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={false}
      />,
    );

    // Header CTA: No Re-enter button, has Get in Touch anchor
    expect(html).not.toContain("Re-enter");
    expect(html).toContain("Get in Touch");
    expect(html).toContain('href="#ld-contact"');
    expect(html).toContain("ldNavContactBtn");

    // Footer CTA: No Enter The Room container
    expect(html).not.toContain("Enter The Room");
    expect(html).not.toContain("ldFootCta");
  });

  it("renders Re-enter in header and Enter The Room in footer when allowRoomEntry is true", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={true}
      />,
    );

    expect(html).toContain("Re-enter");
    expect(html).toContain("Enter The Room");
    expect(html).toContain("ldFootCta");
  });

  it("mounts the blueprint setting-out PortfolioLoader overlay when open", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        isIntroDismissed={true}
      />,
    );

    expect(html).toContain("pl-root");
    expect(html).toContain("pl-sheet");
    expect(html).toContain("SYS.CALIBRATE // 000%");
  });

  it("applies closing roller-shutter state and suppresses PortfolioLoader when isReentering is true", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        isIntroDismissed={true}
        isReentering={true}
      />,
    );

    expect(html).toContain('data-transition-state="closing"');
    expect(html).toContain("closing");
    expect(html).not.toContain("pl-root");
  });

  it("renders circular AssistiveTouch MobileArcadeFab on tablet/mobile and omits Hero arcade button", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={false}
      />,
    );

    expect(html).toContain('data-testid="mobile-arcade-fab"');
    expect(html).toContain('aria-label="Play Arcade · 5 Games"');
    expect(html).toContain('data-icon="only"');
    expect(html).not.toContain('data-testid="hero-play-arcade-btn"');
  });

  it("omits MobileArcadeFab on desktop when allowRoomEntry is true", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={true}
      />,
    );

    expect(html).not.toContain('data-testid="mobile-arcade-fab"');
  });

  it("mounts MobileArcadeModal when triggered on mobile flat landing", async () => {
    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={false}
        initialMobileArcadeOpen={true}
      />,
    );

    expect(html).toContain('data-testid="mobile-arcade-modal"');
    expect(html).toContain("NEON POCKET");
    expect(html).toContain("CARTRIDGE 01 / 05");
  });

  it("opens MobileArcadeModal automatically when URL hash is #arcade", async () => {
    vi.stubGlobal("window", {
      location: { hash: "#arcade", search: "" },
      addEventListener: () => {},
      removeEventListener: () => {},
      innerWidth: 390,
      innerHeight: 844,
    });
    try {
      const html = await renderToHtmlAsync(
        <FlatLanding
          isOpen={true}
          snapshotCanvas={null}
          onReenter={() => {}}
          allowRoomEntry={false}
        />,
      );

      expect(html).toContain('data-testid="mobile-arcade-modal"');
      expect(html).toContain("NEON POCKET");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("omits LiquidGrid and heavy Glisse backdrop observers on touch phones while keeping MobileArcadeFab", async () => {
    setDeviceSnapshotForTesting({
      isMobile: true,
      isTablet: false,
      isMobileOrTablet: true,
      isDesktop: false,
      isTouch: true,
      allowRoom3D: false,
    });

    const html = await renderToHtmlAsync(
      <FlatLanding
        isOpen={true}
        snapshotCanvas={null}
        onReenter={() => {}}
        allowRoomEntry={false}
      />,
    );

    expect(html).toContain("ldBackground");
    expect(html).toContain("ldNavGlassMobile");
    expect(html).toContain("ldTouchPrimaryBtn");
    expect(html).toContain("See my work");
    expect(html).toContain('data-testid="mobile-arcade-fab"');
    expect(html).not.toContain('data-testid="liquid-grid-canvas"');
  });
});




