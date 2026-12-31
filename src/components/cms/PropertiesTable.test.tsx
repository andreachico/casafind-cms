import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PropertiesTable from "./PropertiesTable";

const listPropertiesMock = vi.fn();

vi.mock("@/lib/propertiesApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/propertiesApi")>();

  return {
    ...actual,
    listProperties: (...args: unknown[]) => listPropertiesMock(...args),
    deleteProperty: vi.fn(),
  };
});

describe("PropertiesTable", () => {
  beforeEach(() => {
    listPropertiesMock.mockReset();
  });

  it("shows an error when property data cannot load instead of silently showing zero listings", async () => {
    listPropertiesMock.mockRejectedValue(new Error("Failed to connect to backend"));

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <PropertiesTable />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/failed to load properties/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/failed to connect to backend/i)).toBeInTheDocument();
  });

  it("displays the property type instead of replacing it with listing type", async () => {
    listPropertiesMock.mockResolvedValue([
      {
        id: "p-1",
        title: "Makati Condo",
        description: "City home",
        listing_type: "sale",
        property_type: "condo",
        price: 1500000,
        room_count: 2,
        bathroom_count: 1,
        parking_count: 1,
        property_size: 60,
        lot_size: null,
        image_url: null,
        detail_image_url: null,
        address: "Makati",
        year_built: 2020,
        furnishing: "Fully furnished",
      },
    ]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <PropertiesTable />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Condominium")).toBeInTheDocument();
    expect(screen.getByText("For Sale")).toBeInTheDocument();
  });
});
