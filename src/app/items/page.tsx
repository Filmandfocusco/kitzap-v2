"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useActiveShow } from "../../components/shows/ActiveShowProvider";
import { SignedImage } from "../../components/photos/SignedImage";
import { supabaseClient } from "../../lib/supabase/client";
import RequireAuth from "../../components/RequireAuth";

type Kit = {
  id: string;
  name: string;
};

type Item = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  status: string;
  photo_path: string | null;
  kit_id: string | null;
  created_at: string;
  kit: Kit[] | null;
};

type BarcodeMessage = { tone: "error" | "success"; text: string };

function ItemsPageContent() {
  const { activeShowId } = useActiveShow();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [createStatus, setCreateStatus] = useState<
    "idle" | "saving" | "error" | "success"
  >("idle");
  const [createError, setCreateError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newKitId, setNewKitId] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [newStatus] = useState("IN");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterKitId, setFilterKitId] = useState("all");
  const [barcodeValues, setBarcodeValues] = useState<Record<string, string>>({});
  const [barcodeMessages, setBarcodeMessages] = useState<
    Record<string, BarcodeMessage>
  >({});

  const canCreate = useMemo(
    () => Boolean(activeShowId && newName.trim()),
    [activeShowId, newName],
  );

  const kitOptions = useMemo(
    () => [{ id: "", name: "Unassigned" }, ...kits],
    [kits],
  );

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        if (isActive) {
          router.replace("/login");
        }
        return;
      }

      if (!activeShowId) {
        if (isActive) {
          setItems([]);
          setKits([]);
          setStatus("ready");
        }
        return;
      }

      const [kitsResponse, itemsResponse] = await Promise.all([
        supabaseClient
          .from("kits")
          .select("id, name")
          .eq("show_id", activeShowId)
          .order("created_at", { ascending: true }),
        supabaseClient
          .from("items")
          .select(
            "id, name, description, quantity, status, photo_path, kit_id, created_at, kit:kits(id, name)",
          )
          .eq("show_id", activeShowId)
          .order("created_at", { ascending: true }),
      ]);

      if (kitsResponse.error || itemsResponse.error) {
        if (isActive) {
          setStatus("error");
        }
        return;
      }

      if (isActive) {
        setKits((kitsResponse.data ?? []) as Kit[]);
        setItems((itemsResponse.data ?? []) as Item[]);
        setStatus("ready");
      }
    };

    void loadData();

    return () => {
      isActive = false;
    };
  }, [activeShowId, router]);

  const handleCreateItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!activeShowId || !newName.trim()) {
      return;
    }

    const quantityValue = Number.parseInt(newQuantity, 10);
    if (!Number.isFinite(quantityValue) || quantityValue <= 0) {
      setCreateStatus("error");
      setCreateError("Quantity must be at least 1.");
      return;
    }

    setCreateStatus("saving");
    setCreateError(null);

    const { data, error } = await supabaseClient
      .from("items")
      .insert({
        show_id: activeShowId,
        kit_id: newKitId || null,
        name: newName.trim(),
        quantity: quantityValue,
        status: newStatus,
      })
      .select(
        "id, name, description, quantity, status, photo_path, kit_id, created_at, kit:kits(id, name)",
      )
      .single();

    const createdItem = data as Item | null;

    if (error || !createdItem) {
      setCreateStatus("error");
      setCreateError("Unable to create item right now.");
      return;
    }

    setItems((prev) => [...prev, createdItem]);
    setNewName("");
    setNewKitId("");
    setNewQuantity("1");
    setCreateStatus("success");
  };

  const handleAddBarcode = async (itemId: string) => {
    if (!activeShowId) {
      return;
    }

    const code = barcodeValues[itemId]?.trim();
    if (!code) {
      setBarcodeMessages((prev) => ({
        ...prev,
        [itemId]: { tone: "error", text: "Enter a barcode to add." },
      }));
      return;
    }

    const { data: itemRecord, error: itemError } = await supabaseClient
      .from("items")
      .select("id")
      .eq("id", itemId)
      .eq("show_id", activeShowId)
      .maybeSingle();

    if (itemError || !itemRecord) {
      setBarcodeMessages((prev) => ({
        ...prev,
        [itemId]: {
          tone: "error",
          text: "Unable to verify item belongs to the active show.",
        },
      }));
      return;
    }

    const { error } = await supabaseClient
      .from("item_barcodes")
      .insert({
        item_id: itemId,
        code,
      });

    if (error) {
      setBarcodeMessages((prev) => ({
        ...prev,
        [itemId]: {
          tone: "error",
          text: "Unable to add barcode. It may already exist.",
        },
      }));
      return;
    }

    setBarcodeMessages((prev) => ({
      ...prev,
      [itemId]: { tone: "success", text: "Barcode added." },
    }));
    setBarcodeValues((prev) => ({ ...prev, [itemId]: "" }));
  };

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return items.filter((item) => {
      if (filterKitId !== "all" && (item.kit_id ?? "") !== filterKitId) {
        return false;
      }

      if (normalizedSearch.length > 0) {
        return item.name.toLowerCase().includes(normalizedSearch);
      }

      return true;
    });
  }, [filterKitId, items, searchTerm]);

  if (status === "error") {
    return (
      <section className="card">
        <h1>Items</h1>
        <p>Unable to load items right now.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h1>Items</h1>

      {!activeShowId ? (
        <p>Select a show to manage items.</p>
      ) : (
        <>
          <form className="mt-4 space-y-3" onSubmit={handleCreateItem}>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700" htmlFor="item-name">
                Item name
              </label>
              <input
                id="item-name"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Camera body"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700" htmlFor="item-kit">
                  Kit
                </label>
                <select
                  id="item-kit"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  value={newKitId}
                  onChange={(event) => setNewKitId(event.target.value)}
                >
                  {kitOptions.map((kit) => (
                    <option key={kit.id || "none"} value={kit.id}>
                      {kit.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  className="text-sm font-medium text-gray-700"
                  htmlFor="item-quantity"
                >
                  Quantity
                </label>
                <input
                  id="item-quantity"
                  type="number"
                  min={1}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  value={newQuantity}
                  onChange={(event) => setNewQuantity(event.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Status</span>
              <span className="rounded bg-gray-100 px-3 py-1 font-semibold text-gray-800">
                {newStatus}
              </span>
            </div>
            <button
              type="submit"
              className="rounded bg-black px-4 py-2 text-sm font-semibold text-white disabled:bg-gray-400"
              disabled={!canCreate || createStatus === "saving"}
            >
              {createStatus === "saving" ? "Creating…" : "Create item"}
            </button>
            {createStatus === "error" ? (
              <p className="text-sm text-red-600">{createError}</p>
            ) : null}
            {createStatus === "success" ? (
              <p className="text-sm text-green-600">Item created.</p>
            ) : null}
          </form>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700" htmlFor="item-search">
                  Search
                </label>
                <input
                  id="item-search"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search items"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700" htmlFor="item-filter">
                  Filter by kit
                </label>
                <select
                  id="item-filter"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  value={filterKitId}
                  onChange={(event) => setFilterKitId(event.target.value)}
                >
                  <option value="all">All kits</option>
                  {kitOptions.map((kit) => (
                    <option key={`filter-${kit.id || "none"}`} value={kit.id}>
                      {kit.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {status === "loading" ? (
              <p>Loading items...</p>
            ) : filteredItems.length === 0 ? (
              <p>No items match this view.</p>
            ) : (
              <ul className="space-y-4">
                {filteredItems.map((item) => {
                  const kitName =
                    item.kit?.[0]?.name ||
                    kits.find((kit) => kit.id === item.kit_id)?.name ||
                    "Unassigned";
                  const message = barcodeMessages[item.id];

                  return (
                    <li
                      key={item.id}
                      className="rounded border border-gray-200 p-4"
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold">{item.name}</h2>
                            <span className="rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                              {item.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">Kit: {kitName}</p>
                          <p className="text-sm text-gray-600">
                            Quantity: {item.quantity}
                          </p>
                          {item.description ? (
                            <p className="text-sm text-gray-600">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-col gap-3 md:items-end">
                          {item.photo_path ? (
                            <SignedImage
                              showId={activeShowId}
                              photoPath={item.photo_path}
                              alt={`${item.name} thumbnail`}
                              className="h-24 w-24 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-24 w-24 items-center justify-center rounded border border-dashed border-gray-300 text-xs text-gray-500">
                              No photo
                            </div>
                          )}
                          <div className="w-full space-y-2">
                            <label
                              className="text-xs font-medium text-gray-700"
                              htmlFor={`barcode-${item.id}`}
                            >
                              Add barcode
                            </label>
                            <div className="flex gap-2">
                              <input
                                id={`barcode-${item.id}`}
                                className="w-full rounded border border-gray-300 px-2 py-1 text-xs"
                                value={barcodeValues[item.id] ?? ""}
                                onChange={(event) =>
                                  setBarcodeValues((prev) => ({
                                    ...prev,
                                    [item.id]: event.target.value,
                                  }))
                                }
                                placeholder="Scan or type barcode"
                              />
                              <button
                                type="button"
                                className="rounded bg-black px-3 py-1 text-xs font-semibold text-white"
                                onClick={() => void handleAddBarcode(item.id)}
                              >
                                Add
                              </button>
                            </div>
                            {message ? (
                              <p
                                className={`text-xs ${
                                  message.tone === "success"
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {message.text}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default function ItemsPage() {
  return (
    <RequireAuth>
      <ItemsPageContent />
    </RequireAuth>
  );
}
