"use client"

import { useState, useRef, type ReactNode } from "react"
import { useForm } from "react-hook-form"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Upload } from "lucide-react"
import { toast } from "sonner"
import { useTranslations } from "next-intl"
import type { ItemData } from "./wishlist-items-section"

type FormData = {
  url: string
  title: string
  description: string
  imageUrl: string
  price: string
}

function toFormValues(item?: ItemData): FormData {
  return {
    url: item?.url ?? "",
    title: item?.title ?? "",
    description: item?.description ?? "",
    imageUrl: item?.imageUrl ?? "",
    price: item?.price ?? "",
  }
}

export function ItemDialog({
  item,
  trigger,
  onSave,
}: {
  /** The item to edit. Omit to add a new one. */
  item?: ItemData
  trigger: ReactNode
  onSave: (data: ItemData) => void
}) {
  const t = useTranslations("items")
  const [open, setOpen] = useState(false)
  const [scraping, setScraping] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors },
  } = useForm<FormData>({ defaultValues: toFormValues(item) })

  function handleOpenChange(nextOpen: boolean) {
    // Always start editing from the item's current values.
    if (nextOpen && item) {
      reset(toFormValues(item))
      setPreviewImage(item.imageUrl)
    }
    setOpen(nextOpen)
  }

  async function handleUrlBlur(url: string) {
    if (!url || url === item?.url) return
    try {
      new URL(url)
    } catch {
      return
    }

    setScraping(true)
    try {
      const res = await fetch("/api/og-scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      if (!res.ok) return
      const data = (await res.json()) as {
        title?: string
        description?: string
        imageUrl?: string | null
      }
      // When editing, only fill in blanks so existing details aren't overwritten.
      const canFill = (field: keyof FormData) => !item || !getValues(field)
      if (data.title && canFill("title")) setValue("title", data.title)
      if (data.description && canFill("description")) {
        setValue("description", data.description)
      }
      if (data.imageUrl && canFill("imageUrl")) {
        setValue("imageUrl", data.imageUrl)
        setPreviewImage(data.imageUrl)
      }
    } catch {
      // silent fail — user can fill manually
    } finally {
      setScraping(false)
    }
  }

  async function handleImageUpload(file: File) {
    setUploading(true)
    try {
      const form = new FormData()
      form.append("file", file)
      const res = await fetch("/api/upload", { method: "POST", body: form })
      if (!res.ok) {
        toast.error(t("uploadFailed"))
        return
      }
      const { url } = (await res.json()) as { url: string }
      setValue("imageUrl", url)
      setPreviewImage(url)
    } catch {
      toast.error(t("uploadFailed"))
    } finally {
      setUploading(false)
    }
  }

  function onSubmit(data: FormData) {
    onSave({
      url: data.url || null,
      title: data.title,
      description: data.description || null,
      imageUrl: data.imageUrl || null,
      price: data.price || null,
    })
    reset()
    setPreviewImage(null)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? t("editItemTitle") : t("addItemTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="url">{t("urlLabel")}</Label>
            <Input
              id="url"
              placeholder={t("urlPlaceholder")}
              {...register("url")}
              onBlur={(e) => handleUrlBlur(e.target.value)}
            />
          </div>

          {scraping && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="title">{t("titleLabel")}</Label>
            <Input
              id="title"
              placeholder={t("titlePlaceholder")}
              {...register("title", {
                required: t("titleRequired"),
                maxLength: { value: 200, message: t("titleMax") },
              })}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">{t("descLabel")}</Label>
            <Textarea
              id="description"
              placeholder={t("descPlaceholder")}
              rows={2}
              {...register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="price">{t("priceLabel")}</Label>
            <Input id="price" placeholder={t("pricePlaceholder")} {...register("price")} />
          </div>

          <div className="space-y-1.5">
            <Label>{t("imageLabel")}</Label>
            {previewImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewImage}
                alt={t("imageAlt")}
                className="h-32 w-full rounded-lg object-cover"
              />
            )}
            <div className="flex gap-2">
              <Input
                placeholder={t("imagePlaceholder")}
                {...register("imageUrl", {
                  onChange: (e) => setPreviewImage(e.target.value || null),
                })}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleImageUpload(file)
              }}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={scraping || uploading}>
              {item ? t("save") : t("add")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
