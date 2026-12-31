import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { canManageCmsUsers } from "@/lib/roles";
import {
  createAgentProfile,
  deleteAgentProfile,
  listCmsAgentProfiles,
  updateAgentProfile,
  type AgentProfile,
  type AgentProfileInput,
} from "@/lib/agentProfilesApi";

const emptyProfile = (): AgentProfileInput => ({
  display_name: "",
  title: "",
  agency: "",
  location: "",
  bio: "",
  specialties: [],
  experience_years: 0,
  listing_count: 0,
  rating: 0,
  review_count: 0,
  avatar_url: null,
  is_featured: false,
  is_published: true,
  is_demo: true,
  sort_order: 0,
});

const AgentProfilesTable = () => {
  const { user, token } = useAuth();
  const queryClient = useQueryClient();
  const canManageProfiles = canManageCmsUsers(user?.role, user?.verified ?? true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<AgentProfile | null>(null);
  const [formData, setFormData] = useState<AgentProfileInput>(emptyProfile);
  const [specialtiesText, setSpecialtiesText] = useState("");

  const { data: profiles, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["cms-agent-profiles"],
    queryFn: () => {
      if (!token) throw new Error("Please sign in again to manage agent profiles.");
      return listCmsAgentProfiles(token);
    },
    enabled: canManageProfiles && !!token,
  });

  useEffect(() => {
    if (editingProfile) {
      const { id: _id, slug: _slug, ...profile } = editingProfile;
      setFormData(profile);
      setSpecialtiesText(profile.specialties.join(", "));
    } else {
      setFormData(emptyProfile());
      setSpecialtiesText("");
    }
  }, [editingProfile, dialogOpen]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!token) throw new Error("Please sign in again to manage agent profiles.");
      const input = {
        ...formData,
        specialties: specialtiesText
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        avatar_url: formData.avatar_url?.trim() || null,
      };
      return editingProfile
        ? updateAgentProfile(token, editingProfile.id, input)
        : createAgentProfile(token, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cms-agent-profiles"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-profiles"] });
      toast.success(editingProfile ? "Agent profile updated" : "Agent profile created");
      setDialogOpen(false);
    },
    onError: (saveError: unknown) =>
      toast.error(saveError instanceof Error ? saveError.message : "Could not save profile"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      if (!token) throw new Error("Please sign in again to manage agent profiles.");
      return deleteAgentProfile(token, id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cms-agent-profiles"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-profiles"] });
      toast.success("Agent profile deleted");
    },
    onError: (deleteError: unknown) =>
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete profile"),
  });

  if (!canManageProfiles) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        Only CMS administrators can manage agent profiles.
      </div>
    );
  }

  const updateForm = <K extends keyof AgentProfileInput>(
    key: K,
    value: AgentProfileInput[K],
  ) => setFormData((current) => ({ ...current, [key]: value }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Agent Profiles</h2>
          <p className="text-sm text-muted-foreground">
            {profiles?.length ?? 0} profiles · Demo profiles are labeled publicly.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingProfile(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> Add Profile
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Name / Title</TableHead>
              <TableHead>Agency</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="text-center">Rating</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  Loading agent profiles...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center">
                  <p className="mb-3 text-destructive">
                    {error instanceof Error ? error.message : "Could not load agent profiles."}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => void refetch()}>
                    Retry
                  </Button>
                </TableCell>
              </TableRow>
            ) : profiles?.length ? (
              profiles.map((profile) => (
                <TableRow key={profile.id}>
                  <TableCell>
                    <p className="font-medium">{profile.display_name}</p>
                    <p className="text-xs text-muted-foreground">{profile.title}</p>
                  </TableCell>
                  <TableCell>{profile.agency}</TableCell>
                  <TableCell>{profile.location}</TableCell>
                  <TableCell className="text-center">
                    {profile.rating.toFixed(1)} ({profile.review_count})
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={profile.is_published ? "default" : "outline"}>
                        {profile.is_published ? "Published" : "Draft"}
                      </Badge>
                      {profile.is_demo && <Badge variant="secondary">Demo</Badge>}
                      {profile.is_featured && <Badge variant="outline">Featured</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${profile.display_name}`}
                        onClick={() => {
                          setEditingProfile(profile);
                          setDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${profile.display_name}`}
                        className="text-destructive hover:text-destructive"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete ${profile.display_name}'s profile?`)) {
                            deleteMutation.mutate(profile.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No agent profiles yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProfile ? "Edit Agent Profile" : "Add Agent Profile"}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              saveMutation.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="agent-name">Display name</Label>
                <Input
                  id="agent-name"
                  required
                  maxLength={100}
                  value={formData.display_name}
                  onChange={(event) => updateForm("display_name", event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="agent-title">Title</Label>
                <Input
                  id="agent-title"
                  required
                  maxLength={120}
                  value={formData.title}
                  onChange={(event) => updateForm("title", event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="agent-agency">Agency</Label>
                <Input
                  id="agent-agency"
                  required
                  maxLength={120}
                  value={formData.agency}
                  onChange={(event) => updateForm("agency", event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="agent-location">Location</Label>
                <Input
                  id="agent-location"
                  required
                  maxLength={120}
                  value={formData.location}
                  onChange={(event) => updateForm("location", event.target.value)}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="agent-bio">Bio</Label>
              <Textarea
                id="agent-bio"
                required
                maxLength={800}
                value={formData.bio}
                onChange={(event) => updateForm("bio", event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="agent-specialties">Specialties (comma-separated)</Label>
              <Input
                id="agent-specialties"
                value={specialtiesText}
                onChange={(event) => setSpecialtiesText(event.target.value)}
                placeholder="Residential, Condominium, Investment"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <Label htmlFor="agent-experience">Years</Label>
                <Input
                  id="agent-experience"
                  type="number"
                  min={0}
                  max={80}
                  value={formData.experience_years}
                  onChange={(event) => updateForm("experience_years", Number(event.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="agent-listings">Listings</Label>
                <Input
                  id="agent-listings"
                  type="number"
                  min={0}
                  value={formData.listing_count}
                  onChange={(event) => updateForm("listing_count", Number(event.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="agent-rating">Sample rating</Label>
                <Input
                  id="agent-rating"
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={formData.rating}
                  onChange={(event) => updateForm("rating", Number(event.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="agent-reviews">Sample reviews</Label>
                <Input
                  id="agent-reviews"
                  type="number"
                  min={0}
                  value={formData.review_count}
                  onChange={(event) => updateForm("review_count", Number(event.target.value))}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="agent-avatar">Avatar URL (optional)</Label>
              <Input
                id="agent-avatar"
                type="url"
                value={formData.avatar_url ?? ""}
                onChange={(event) => updateForm("avatar_url", event.target.value || null)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ["is_demo", "Fictional demo profile"],
                ["is_published", "Published"],
                ["is_featured", "Featured profile"],
              ] as const).map(([field, label]) => (
                <div key={field} className="flex items-center gap-2">
                  <Checkbox
                    id={`agent-${field}`}
                    checked={formData[field]}
                    onCheckedChange={(checked) => updateForm(field, checked === true)}
                  />
                  <Label htmlFor={`agent-${field}`}>{label}</Label>
                </div>
              ))}
            </div>
            <div>
              <Label htmlFor="agent-sort">Display order</Label>
              <Input
                id="agent-sort"
                type="number"
                min={0}
                value={formData.sort_order}
                onChange={(event) => updateForm("sort_order", Number(event.target.value))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : editingProfile ? "Save Changes" : "Create Profile"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentProfilesTable;
