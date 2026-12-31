import { describe, expect, it } from "vitest";
import { normalizeProperty } from "./propertiesApi";

describe("propertiesApi", () => {
  it("keeps imageUrl in the normalized property payload and resolves relative URLs", () => {
    const result = normalizeProperty({
      id: "p-1",
      title: "Test Condo",
      description: "Nice condo",
      listingType: "sale",
      propertyType: "condo",
      price: 1500000,
      roomCount: 2,
      bathroomCount: 2,
      parkingCount: 1,
      propertySize: 60,
      lotSize: null,
      imageUrl: "/uploads/test.jpg",
      detailImageUrl: "/uploads/detail-test.jpg",
    });

    expect(result.image_url).toBe("http://127.0.0.1:8000/uploads/test.jpg");
    expect(result.detail_image_url).toBe("http://127.0.0.1:8000/uploads/detail-test.jpg");
    expect(result.property_type).toBe("condo");
  });

  it("normalizes unapproved property types to house", () => {
    const result = normalizeProperty({
      id: "p-2",
      title: "Test Property",
      listingType: "sale",
      propertyType: "villa",
      price: 1000000,
      roomCount: 1,
      bathroomCount: 1,
      parkingCount: 0,
    });

    expect(result.property_type).toBe("house");
  });
});
