"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { SignedImage } from "../../components/photos/SignedImage";
import { RequireAuth } from "../../components/RequireAuth";
import { useActiveShow } from "../../components/shows/ActiveShowProvider";
import { supabaseClient } from "../../lib/supabase/client";
import RequireAuth from "../../components/RequireAuth";

type Kit = {
  id: string;
  name: string;
};

type Item = {
  id: string;
  name: string;
  quantity: number;
  status: string;
  photo_path: string | null;
  kit_id: string | null;
  show_id?: string;
  kit?: Array<{ id: string; name: string }> | null;
};

type RecentScan = {
  id: string;
  code: string;
  found: boolean;
  itemName?: string;
  kitName?: string;
  lastAction?: string | null;
};

type ActionOption = {
  label: string;
  type: string;
  status: string;
};

const ACTIONS: ActionOption[] = [
  { label: "Check In", type: "IN", status: "IN" },
  { label: "Check Out", type: "OUT", status: "OUT" },
  { label: "Transfer", type: "TRANSFER", status: "TRANSFER" },
  { label: "Return to Rental", type: "RETURN", status: "RETURN" },
  { label: "Damage/Repair", type: "DAMAGE", status: "DAMAGE" },
  { label: "Missing", type: "MISSING", status: "MISSING" },
];

function ScanPageContent() {
  const { activeShowId } = useActiveShow();
  const [scanValue, setScanValue] = useState("");
  const [scanStatus, setScanStatus] = useState<
    "idle" | "loading" | "found" | "not_found" | "error"
  >("idle");
  const [currentItem, setCurrentItem] = useState<Item | null>(null);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);
  const [currentScanId, setCurrentScanId] = useState<string | null>(null);
  const [kits, setKits] = useState<Kit[]>([]);
  const [createName, setCreateName] = useState("");
  const [createKitId, setCreateKitId] = useState("");
  const [createQuantity, setCreateQuantity] = useState("1");
  const [createStatus, setCreateStatus] = useState<
    "idle" | "saving" | "error" | "success"
  >("idle");
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<
    "idle" | "saving" | "error" | "success"
  >("idle");
  const [actionError, setActionError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const kitOptions = useMemo(
    () => [{ id: "", name: "Unassigned" }, ...kits],
    [kits],
  );

  const focusInput = useCallback(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, []);

  useEffect(() => {
    focusInput();
  }, [focusInput]);

  useEffect(() => {
    if (!activeShowId) {
      setKits([]);
      return;
    }

    let isActive = true;

    const loadKits = async () => {
      const { data, error } = await supabaseClient
        .from("kits")
        .select("id, name")
        .eq("show_id", activeShowId)
        .order("created_at", { ascending: true });

      if (!isActive) {
        return;
      }

      if (error) {
        setKits([]);
        return;
      }

      setKits((data as Kit[]) ?? []);
    };

    void loadKits();

    return () => {
      isActive = false;
    };
  }, [activeShowId]);

  const updateRecentScan = useCallback((scanId: string, updates: Partial<RecentScan>) => {
    setRecentScans((prev) =>
      prev.map((scan) => (scan.id === scanId ? { ...scan, ...updates } : scan)),
    );
  }, []);

  const addRecentScan = useCallback((entry: RecentScan) => {
    setRecentScans((prev) => [entry, ...prev].slice(0, 15));
  }, []);

  const handleScanSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!activeShowId) {
      setScanMessage("Select a show to scan items.");
      setScanStatus("error");
      return;
    }

    const code = scanValue.trim();
    if (!code) {
      return;
    }

    setScanStatus("loading");
    setScanMessage(null);
    setCurrentItem(null);
    setActionStatus("idle");
    setActionError(null);
    setCreateStatus("idle");
    setCreateError(null);

    const scanId = crypto.randomUUID();
    setCurrentScanId(scanId);

    const { data, error } = await supabaseClient
      .from("item_barcodes")
      .select(
        "code, item:items!inner(id, name, quantity, status, photo_path, kit_id, show_id, kit:kits(id, name))",
      )
      .eq("code", code)
      .eq("item.show_id", activeShowId)
      .maybeSingle();

    if (error) {
      setScanStatus("error");
      setScanMessage("Unable to resolve barcode right now.");
      addRecentScan({
        id: scanId,
        code,
        found: false,
      });
      setScanValue("");
      focusInput();
      return;
    }

    const foundItem: Item | null = data?.item?.[0] ?? null;
    if (!foundItem) {
      setScanStatus("not_found");
      setScanMessage("Not found.");
      addRecentScan({
        id: scanId,
        code,
        found: false,
      });
      setScanValue("");
      focusInput();
      return;
    }

    if (foundItem.show_id && foundItem.show_id !== activeShowId) {
      setScanStatus("not_found");
      setScanMessage("Not found.");
      addRecentScan({
        id: scanId,
        code,
        found: false,
      });
      setScanValue("");
      focusInput();
      return;
    }
    setCurrentItem(foundItem);
    setScanStatus("found");
    setScanMessage(null);
    addRecentScan({
      id: scanId,
      code,
      found: true,
      itemName: foundItem.name,
      kitName: foundItem.kit?.[0]?.name ?? "Unassigned",
      lastAction: null,
    });
    setScanValue("");
    focusInput();
  };

  const handleCreateItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeShowId) {
      return;
    }

    const code = scanValue.trim() || recentScans[0]?.code;
    const name = createName.trim();
    if (!code || !name) {
      setCreateStatus("error");
      setCreateError("Name is required to create an item.");
      return;
    }

    const quantityValue = Number.parseInt(createQuantity, 10);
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
        kit_id: createKitId || null,
        name,
        quantity: quantityValue,
        status: "IN",
      })
      .select(
        "id, name, quantity, status, photo_path, kit_id, show_id, kit:kits(id, name)",
      )
      .single();

    if (error || !data) {
      setCreateStatus("error");
      setCreateError("Unable to create the item right now.");
      return;
    }

    const { error: barcodeError } = await supabaseClient
      .from("item_barcodes")
      .insert({
        item_id: data.id,
        code,
      });

    if (barcodeError) {
      setCreateStatus("error");
      setCreateError("Item created, but barcode could not be added.");
      return;
    }

    setCreateStatus("success");
    setCreateName("");
    setCreateKitId("");
    setCreateQuantity("1");
    setCurrentItem(data as Item);
    setScanStatus("found");
    setScanMessage(null);
    if (currentScanId) {
      updateRecentScan(currentScanId, {
        found: true,
        itemName: data.name,
        kitName: data.kit?.[0]?.name ?? "Unassigned",
      });
    }
    focusInput();
  };

  const handleAction = async (action: ActionOption) => {
    if (!currentItem || !activeShowId) {
      return;
    }

    if (currentItem.show_id && currentItem.show_id !== activeShowId) {
      return;
    }

    setActionStatus("saving");
    setActionError(null);

    const { error: movementError } = await supabaseClient
      .from("movements")
      .insert({
        item_id: currentItem.id,
        type: action.type,
      });

    if (movementError) {
      setActionStatus("error");
      setActionError("Unable to log the movement.");
      return;
    }

    const { error: itemError } = await supabaseClient
      .from("items")
      .update({
        status: action.status,
      })
      .eq("id", currentItem.id)
      .eq("show_id", activeShowId);

    if (itemError) {
      setActionStatus("error");
      setActionError("Unable to update item status.");
      return;
    }

    const updatedItem = { ...currentItem, status: action.status };
    setCurrentItem(updatedItem);
    setActionStatus("success");
    if (currentScanId) {
      updateRecentScan(currentScanId, { lastAction: action.label });
    }
    focusInput();
  };

  return (
    <RequireAuth>
      <section className="card" onClick={focusInput}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Scan</h1>
          <p className="text-sm text-gray-600">Runtime scanning for the active show.</p>
        </div>
        <div className="text-right text-xs text-gray-500">
          {activeShowId ? "Show active" : "No active show"}
        </div>
      </div>

      {!activeShowId ? (
        <p className="mt-4">Select a show to start scanning items.</p>
      ) : (
        <div className="mt-6 space-y-6">
          <form className="space-y-2" onSubmit={handleScanSubmit}>
            <label className="text-sm font-medium text-gray-700" htmlFor="scan-input">
              Scanner input
            </label>
            <input
              id="scan-input"
              ref={inputRef}
              className="w-full rounded border border-gray-300 px-4 py-3 text-lg tracking-wide"
              value={scanValue}
              onChange={(event) => setScanValue(event.target.value)}
              onBlur={() => setTimeout(focusInput, 0)}
              placeholder="Scan barcode and press Enter"
              autoComplete="off"
            />
            {scanStatus === "loading" && (
              <p className="text-sm text-gray-500">Looking up barcode…</p>
            )}
            {scanMessage && (
              <p className="text-sm text-red-600">{scanMessage}</p>
            )}
          </form>

          {scanStatus === "not_found" && (
            <div className="rounded border border-dashed border-gray-300 bg-gray-50 p-4">
              <h2 className="text-lg font-semibold text-gray-900">Not found</h2>
              <p className="text-sm text-gray-600">
                This barcode is not registered to an item in the active show.
              </p>
              <form className="mt-4 grid gap-3 md:grid-cols-3" onSubmit={handleCreateItem}>
                <div className="md:col-span-2">
                  <label
                    className="text-xs font-medium uppercase text-gray-500"
                    htmlFor="create-name"
                  >
                    Item name
                  </label>
                  <input
                    id="create-name"
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    value={createName}
                    onChange={(event) => setCreateName(event.target.value)}
                    placeholder="e.g. Wireless mic"
                  />
                </div>
                <div>
                  <label
                    className="text-xs font-medium uppercase text-gray-500"
                    htmlFor="create-qty"
                  >
                    Quantity
                  </label>
                  <input
                    id="create-qty"
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    value={createQuantity}
                    onChange={(event) => setCreateQuantity(event.target.value)}
                    inputMode="numeric"
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    className="text-xs font-medium uppercase text-gray-500"
                    htmlFor="create-kit"
                  >
                    Kit
                  </label>
                  <select
                    id="create-kit"
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    value={createKitId}
                    onChange={(event) => setCreateKitId(event.target.value)}
                  >
                    {kitOptions.map((kit) => (
                      <option key={kit.id || "none"} value={kit.id}>
                        {kit.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium uppercase text-gray-500" htmlFor="create-code">
                    Barcode
                  </label>
                  <input
                    id="create-code"
                    className="mt-1 w-full rounded border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
                    value={scanValue.trim() || recentScans[0]?.code || ""}
                    readOnly
                  />
                </div>
                <div className="md:col-span-3 flex items-center gap-3">
                  <button
                    type="submit"
                    className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    disabled={createStatus === "saving"}
                  >
                    {createStatus === "saving" ? "Creating…" : "Create item"}
                  </button>
                  {createError && <span className="text-sm text-red-600">{createError}</span>}
                  {createStatus === "success" && (
                    <span className="text-sm text-green-600">Item created.</span>
                  )}
                </div>
              </form>
            </div>
          )}

          {scanStatus === "found" && currentItem && (
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded bg-gray-100">
                  {currentItem.photo_path ? (
                    <SignedImage
                      showId={activeShowId}
                      photoPath={currentItem.photo_path}
                      alt={currentItem.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-gray-500">No photo</span>
                  )}
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {currentItem.name}
                  </h2>
                  <div className="mt-1 text-sm text-gray-600">
                    <span className="font-medium">Kit:</span>{" "}
                    {currentItem.kit?.[0]?.name ?? "Unassigned"}
                  </div>
                  <div className="mt-1 text-sm text-gray-600">
                    <span className="font-medium">Quantity:</span> {currentItem.quantity}
                  </div>
                  <div className="mt-1 text-sm text-gray-600">
                    <span className="font-medium">Status:</span> {currentItem.status}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <h3 className="text-sm font-semibold text-gray-700">Actions</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {ACTIONS.map((action) => (
                    <button
                      key={action.type}
                      type="button"
                      className="rounded border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600"
                      onClick={() => handleAction(action)}
                      disabled={actionStatus === "saving"}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
                {actionError && <p className="mt-2 text-sm text-red-600">{actionError}</p>}
                {actionStatus === "success" && (
                  <p className="mt-2 text-sm text-green-600">Movement recorded.</p>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-gray-700">Recent scans</h3>
            {recentScans.length === 0 ? (
              <p className="mt-2 text-sm text-gray-500">No scans yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {recentScans.map((scan) => (
                  <li
                    key={scan.id}
                    className="rounded border border-gray-200 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium text-gray-800">{scan.code}</div>
                        {scan.found ? (
                          <div className="text-xs text-gray-600">
                            {scan.itemName} · {scan.kitName}
                          </div>
                        ) : (
                          <div className="text-xs text-red-600">Not found</div>
                        )}
                      </div>
                      <div className="text-xs text-gray-500">
                        {scan.lastAction ? `Last: ${scan.lastAction}` : "—"}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      </section>
    </RequireAuth>
  );
}

export default function ScanPage() {
  return (
    <RequireAuth>
      <ScanPageContent />
    </RequireAuth>
  );
}
