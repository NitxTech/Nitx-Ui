import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import { SpaceSelectorProvider, useSpaceSelector } from "../context";
import { getSpaceImageUrl } from "../lib/space-avatar-utils";
import type { ProxySpace, SpaceSelectorApi } from "../types";

const savedSpace: ProxySpace = { space_uuid: "s1", proxyId: "s1", name: "Studio" };
const NEW_IMAGE = "https://example.com/new.png";

function Probe() {
  const { activeSpace, spaces, refreshSpaces } = useSpaceSelector();
  return (
    <>
      <p data-testid="active">{getSpaceImageUrl(activeSpace) ?? "none"}</p>
      <p data-testid="listed">{getSpaceImageUrl(spaces[0]) ?? "none"}</p>
      <button onClick={() => refreshSpaces()}>refresh</button>
    </>
  );
}

function renderProvider(api?: Partial<SpaceSelectorApi>, onRefreshSpaces?: () => void) {
  return render(
    <SpaceSelectorProvider
      spaces={[savedSpace]}
      activeSpace={savedSpace}
      onSpaceSelect={() => {}}
      onRefreshSpaces={onRefreshSpaces}
      api={api as SpaceSelectorApi}
    >
      <Probe />
    </SpaceSelectorProvider>,
  );
}

describe("space images from the server", () => {
  it("shows an image the host's saved list does not have", async () => {
    const fetchSpaces = vi.fn().mockResolvedValue([{ ...savedSpace, image: NEW_IMAGE }]);
    renderProvider({ fetchSpaces });

    await waitFor(() => expect(screen.getByTestId("active").textContent).toBe(NEW_IMAGE));
    expect(screen.getByTestId("listed").textContent).toBe(NEW_IMAGE);
    expect(fetchSpaces).toHaveBeenCalledTimes(1);
  });

  it("looks the image up again when the spaces are refreshed", async () => {
    const fetchSpaces = vi
      .fn()
      .mockResolvedValueOnce([savedSpace])
      .mockResolvedValueOnce([{ ...savedSpace, image: NEW_IMAGE }]);
    const onRefreshSpaces = vi.fn();
    renderProvider({ fetchSpaces }, onRefreshSpaces);
    await waitFor(() => expect(fetchSpaces).toHaveBeenCalledTimes(1));

    screen.getByRole("button", { name: "refresh" }).click();

    await waitFor(() => expect(screen.getByTestId("active").textContent).toBe(NEW_IMAGE));
    expect(onRefreshSpaces).toHaveBeenCalledTimes(1);
  });

  it("keeps the host's spaces when the lookup fails or is not provided", async () => {
    const fetchSpaces = vi.fn().mockRejectedValue(new Error("offline"));
    const view = renderProvider({ fetchSpaces });
    await waitFor(() => expect(fetchSpaces).toHaveBeenCalled());
    expect(screen.getByTestId("listed").textContent).toBe("none");
    view.unmount();

    renderProvider(undefined);
    expect(screen.getByTestId("active").textContent).toBe("none");
  });
});
