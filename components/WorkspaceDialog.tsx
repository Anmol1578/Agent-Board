"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createWorkspace, updateWorkspace } from "@/actions/workspace";
import { useUpgradeDialog } from "@/components/UpgradeDialog";
import { UPGRADE_REASONS } from "@/lib/plan-limits";
import { useFetch } from "@/hooks/use-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type EditableWorkspace = { id: string; name: string; description: string | null };

export function WorkspaceDialog({
  workspace,
  trigger,
  open,
  onOpenChange,
}: {
  workspace?: EditableWorkspace;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="bg-white border-[#dcdcd9] text-[#111111]">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-semibold text-[#111111]">
            {workspace ? "Edit workspace" : "Create a workspace"}
          </DialogTitle>
        </DialogHeader>
        <WorkspaceForm workspace={workspace} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function WorkspaceForm({
  workspace,
  onDone,
}: {
  workspace?: EditableWorkspace;
  onDone: () => void;
}) {
  const [name, setName] = useState(workspace?.name ?? "");
  const [description, setDescription] = useState(workspace?.description ?? "");
  const router = useRouter();
  const { fn: createWorkspaceFn, loading: creating } = useFetch(createWorkspace);
  const { fn: updateWorkspaceFn, loading: updating } = useFetch(updateWorkspace);
  const loading = creating || updating;
  const openUpgrade = useUpgradeDialog();

  const handleSubmit = async () => {
    if (workspace) {
      const updated = await updateWorkspaceFn(workspace.id, name, description);
      if (updated) onDone();
      return;
    }
    const result = await createWorkspaceFn(name, description);
    if (!result) return;
    onDone();
    if ("limit" in result) return openUpgrade(UPGRADE_REASONS[result.limit]);
    router.push(`/workspace/${result.workspace.id}`);
  };

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="workspace-name" className="text-xs font-medium text-[#111111]">
          Name
        </Label>
        <Input
          id="workspace-name"
          placeholder="Q1 Architecture Spec"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          className="border-[#dcdcd9] bg-white text-[#111111]"
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="workspace-description" className="text-xs font-medium text-[#111111]">
          Description <span className="text-[#6b6b6a]">(optional)</span>
        </Label>
        <Textarea
          id="workspace-description"
          placeholder="What's this workspace for?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="border-[#dcdcd9] bg-white text-[#111111]"
        />
      </div>
      <DialogFooter>
        <Button
          onClick={handleSubmit}
          disabled={loading || !name.trim()}
          className="bg-[#111111] text-white hover:bg-[#2a2a2a]"
        >
          {loading ? "Saving..." : workspace ? "Save" : "Create"}
        </Button>
      </DialogFooter>
    </>
  );
}
