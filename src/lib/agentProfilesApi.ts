export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export interface AgentProfile {
  id: number;
  slug: string;
  display_name: string;
  title: string;
  agency: string;
  location: string;
  bio: string;
  specialties: string[];
  experience_years: number;
  listing_count: number;
  rating: number;
  review_count: number;
  avatar_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  is_demo: boolean;
  sort_order: number;
}

export type AgentProfileInput = Omit<AgentProfile, "id" | "slug">;

const PROFILE_FIELDS = `
  id
  slug
  displayName
  title
  agency
  location
  bio
  specialties
  experienceYears
  listingCount
  rating
  reviewCount
  avatarUrl
  isFeatured
  isPublished
  isDemo
  sortOrder
`;

type RawProfile = Record<string, unknown>;

function normalizeProfile(raw: RawProfile): AgentProfile {
  return {
    id: Number(raw.id),
    slug: String(raw.slug ?? ""),
    display_name: String(raw.displayName ?? ""),
    title: String(raw.title ?? ""),
    agency: String(raw.agency ?? ""),
    location: String(raw.location ?? ""),
    bio: String(raw.bio ?? ""),
    specialties: Array.isArray(raw.specialties)
      ? raw.specialties.map(String)
      : [],
    experience_years: Number(raw.experienceYears ?? 0),
    listing_count: Number(raw.listingCount ?? 0),
    rating: Number(raw.rating ?? 0),
    review_count: Number(raw.reviewCount ?? 0),
    avatar_url: (raw.avatarUrl as string | null) ?? null,
    is_featured: Boolean(raw.isFeatured),
    is_published: Boolean(raw.isPublished),
    is_demo: Boolean(raw.isDemo),
    sort_order: Number(raw.sortOrder ?? 0),
  };
}

async function graphql<T>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(payload.errors[0].message);
  return payload.data as T;
}

export async function listPublishedAgentProfiles(): Promise<AgentProfile[]> {
  const data = await graphql<{ agentProfiles: RawProfile[] }>(
    `query { agentProfiles { ${PROFILE_FIELDS} } }`,
  );
  return (data.agentProfiles ?? []).map(normalizeProfile);
}

export async function listCmsAgentProfiles(token: string): Promise<AgentProfile[]> {
  const data = await graphql<{ cmsAgentProfiles: RawProfile[] }>(
    `query { cmsAgentProfiles { ${PROFILE_FIELDS} } }`,
    undefined,
    token,
  );
  return (data.cmsAgentProfiles ?? []).map(normalizeProfile);
}

function mutationFields(input: AgentProfileInput) {
  return {
    displayName: input.display_name,
    title: input.title,
    agency: input.agency,
    location: input.location,
    bio: input.bio,
    specialties: input.specialties,
    experienceYears: input.experience_years,
    listingCount: input.listing_count,
    rating: input.rating,
    reviewCount: input.review_count,
    avatarUrl: input.avatar_url,
    isFeatured: input.is_featured,
    isPublished: input.is_published,
    isDemo: input.is_demo,
    sortOrder: input.sort_order,
  };
}

export async function createAgentProfile(
  token: string,
  input: AgentProfileInput,
): Promise<AgentProfile> {
  const data = await graphql<{ createAgentProfile: RawProfile }>(
    `mutation CreateAgentProfile(
      $displayName: String!, $title: String!, $agency: String!, $location: String!,
      $bio: String!, $specialties: [String!]!, $experienceYears: Int!,
      $listingCount: Int!, $rating: Float!, $reviewCount: Int!,
      $avatarUrl: String, $isFeatured: Boolean!, $isPublished: Boolean!,
      $isDemo: Boolean!, $sortOrder: Int!
    ) {
      createAgentProfile(
        displayName: $displayName, title: $title, agency: $agency,
        location: $location, bio: $bio, specialties: $specialties,
        experienceYears: $experienceYears, listingCount: $listingCount,
        rating: $rating, reviewCount: $reviewCount, avatarUrl: $avatarUrl,
        isFeatured: $isFeatured, isPublished: $isPublished,
        isDemo: $isDemo, sortOrder: $sortOrder
      ) { ${PROFILE_FIELDS} }
    }`,
    mutationFields(input),
    token,
  );
  return normalizeProfile(data.createAgentProfile);
}

export async function updateAgentProfile(
  token: string,
  id: number,
  input: AgentProfileInput,
): Promise<AgentProfile> {
  const data = await graphql<{ updateAgentProfile: RawProfile }>(
    `mutation UpdateAgentProfile(
      $id: Int!, $displayName: String, $title: String, $agency: String,
      $location: String, $bio: String, $specialties: [String!],
      $experienceYears: Int, $listingCount: Int, $rating: Float,
      $reviewCount: Int, $avatarUrl: String, $isFeatured: Boolean,
      $isPublished: Boolean, $isDemo: Boolean, $sortOrder: Int,
      $clearAvatar: Boolean!
    ) {
      updateAgentProfile(
        id: $id, displayName: $displayName, title: $title, agency: $agency,
        location: $location, bio: $bio, specialties: $specialties,
        experienceYears: $experienceYears, listingCount: $listingCount,
        rating: $rating, reviewCount: $reviewCount, avatarUrl: $avatarUrl,
        isFeatured: $isFeatured, isPublished: $isPublished,
        isDemo: $isDemo, sortOrder: $sortOrder, clearAvatar: $clearAvatar
      ) { ${PROFILE_FIELDS} }
    }`,
    {
      id,
      ...mutationFields(input),
      clearAvatar: !input.avatar_url,
    },
    token,
  );
  return normalizeProfile(data.updateAgentProfile);
}

export async function deleteAgentProfile(token: string, id: number): Promise<void> {
  await graphql<{ deleteAgentProfile: boolean }>(
    `mutation DeleteAgentProfile($id: Int!) { deleteAgentProfile(id: $id) }`,
    { id },
    token,
  );
}
