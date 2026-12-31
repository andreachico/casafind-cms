import { afterEach, describe, expect, it, vi } from "vitest";
import { listCmsAgentProfiles } from "./agentProfilesApi";

describe("agentProfilesApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the CMS bearer token when listing profiles", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            cmsAgentProfiles: [
              {
                id: 7,
                slug: "sample-agent",
                displayName: "Sample Agent",
                title: "Property Consultant",
                agency: "Sample Realty",
                location: "Makati",
                bio: "Fictional sample profile.",
                specialties: ["Residential"],
                experienceYears: 5,
                listingCount: 12,
                rating: 4.5,
                reviewCount: 8,
                avatarUrl: null,
                isFeatured: false,
                isPublished: true,
                isDemo: true,
                sortOrder: 1,
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const profiles = await listCmsAgentProfiles("admin-token");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/graphql"),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer admin-token",
        }),
      }),
    );
    expect(profiles[0]).toMatchObject({
      display_name: "Sample Agent",
      is_demo: true,
      specialties: ["Residential"],
    });
  });
});
