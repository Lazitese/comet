"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";
import { createGroupAction } from "@/actions/admin";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";

interface GroupClientControlsProps {
  allMembers?: any[];
  group?: any;
}

export function GroupClientControls({
  allMembers,
  group,
}: GroupClientControlsProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const { t } = useLanguage();

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error("Group name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createGroupAction({ name: groupName, description });
      if (res.success) {
        toast.success(`Group "${groupName}" created successfully!`);
        setShowCreateModal(false);
        setGroupName("");
        setDescription("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create group");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setShowCreateModal(true)}
        size="sm"
        className="gap-1.5"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>
          {group ? t("group.action.edit") : t("group.modal.create_btn")}
        </span>
      </Button>

      {/* Create/Edit Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gs-bg/80 backdrop-blur-sm animate-fade-in text-left">
          <div className="bg-gs-surface border border-gs-border max-w-md w-full rounded-xl p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gs-border">
              <h3 className="text-sm font-semibold text-gs-text-primary">
                {group
                  ? t("group.modal.edit_title")
                  : t("group.modal.create_title")}
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gs-text-tertiary hover:text-gs-text-primary p-1 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gs-text-secondary block">
                  {t("group.modal.name_label")}
                </label>
                <Input
                  placeholder={t("group.modal.name_placeholder")}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-gs-text-secondary block">
                  {t("group.modal.desc_label")}
                </label>
                <textarea
                  className="w-full rounded-lg border border-gs-border bg-gs-elevated p-2.5 text-sm text-gs-text-primary placeholder:text-gs-text-tertiary focus:border-gs-blue/50 focus:ring-2 focus:ring-gs-blue/20 transition-all duration-150 outline-none h-20"
                  placeholder={t("group.modal.desc_placeholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gs-border">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCreateModal(false)}
                >
                  {t("group.modal.cancel")}
                </Button>
                <Button type="submit" size="sm" isLoading={isSubmitting}>
                  {group
                    ? t("group.modal.save_btn")
                    : t("group.modal.create_btn")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
