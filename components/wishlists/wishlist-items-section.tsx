"use client"

import { useOptimistic, useTransition } from "react"
import {
  addWishlistItem,
  deleteWishlistItem,
  updateWishlistItem,
} from "@/app/actions/items"
import { ItemDialog } from "./item-dialog"
import { OwnerItemRow } from "./owner-item-row"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { useTranslations } from "next-intl"

type Item = {
  id: string
  title: string
  description?: string | null
  imageUrl?: string | null
  price?: string | null
  url?: string | null
  claimedByName?: string | null
}

export type ItemData = {
  url: string | null
  title: string
  description: string | null
  imageUrl: string | null
  price: string | null
}

type OptimisticAction =
  | { type: "add"; item: Item }
  | { type: "update"; id: string; data: ItemData }
  | { type: "remove"; id: string }

function reducer(state: Item[], action: OptimisticAction): Item[] {
  if (action.type === "add") return [...state, action.item]
  if (action.type === "update") {
    return state.map((i) =>
      i.id === action.id ? { ...i, ...action.data } : i
    )
  }
  if (action.type === "remove") return state.filter((i) => i.id !== action.id)
  return state
}

export function WishlistItemsSection({
  wishlistId,
  initialItems,
}: {
  wishlistId: string
  initialItems: Item[]
}) {
  const t = useTranslations("wishlists")
  const tItems = useTranslations("items")
  const [optimisticItems, updateOptimistic] = useOptimistic(initialItems, reducer)
  const [, startTransition] = useTransition()

  function handleAdd(data: ItemData) {
    const tempItem: Item = {
      id: `pending-${Date.now()}`,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl,
      price: data.price,
      url: data.url,
      claimedByName: null,
    }
    startTransition(async () => {
      updateOptimistic({ type: "add", item: tempItem })
      try {
        await addWishlistItem(wishlistId, data)
        toast.success(tItems("added"))
      } catch {
        toast.error(tItems("addFailed"))
      }
    })
  }

  function handleEdit(itemId: string, data: ItemData) {
    startTransition(async () => {
      updateOptimistic({ type: "update", id: itemId, data })
      try {
        await updateWishlistItem(itemId, data)
        toast.success(tItems("updated"))
      } catch {
        toast.error(tItems("updateFailed"))
      }
    })
  }

  function handleDelete(itemId: string) {
    startTransition(async () => {
      updateOptimistic({ type: "remove", id: itemId })
      try {
        await deleteWishlistItem(itemId)
        toast.success(tItems("removed"))
      } catch {
        toast.error(tItems("removeFailed"))
      }
    })
  }

  const claimedCount = optimisticItems.filter((i) => i.claimedByName).length

  const addDialog = (
    <ItemDialog
      onSave={handleAdd}
      trigger={
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          {tItems("addItem")}
        </Button>
      }
    />
  )

  if (optimisticItems.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t("noItems")}</p>
        {addDialog}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {t("items", { count: optimisticItems.length })}
        </p>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {t("claimed", { count: claimedCount })}
          </Badge>
          {addDialog}
        </div>
      </div>
      {optimisticItems.map((item) => (
        <OwnerItemRow
          key={item.id}
          item={item}
          isPending={item.id.startsWith("pending-")}
          onEdit={(data) => handleEdit(item.id, data)}
          onDelete={() => handleDelete(item.id)}
        />
      ))}
    </div>
  )
}
