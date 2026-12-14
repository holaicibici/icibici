"use client";

import * as React from "react";
import { Compass, Globe, MapPin, Search, X } from "lucide-react";
import { normalizeLocationText } from "@/lib/catalog";
import {
  groupLocationOptions,
  searchLocationOptions,
  type LocationKind,
  type LocationOption,
} from "@/lib/locations";
import { cn } from "@/lib/utils";

interface LocationAutocompleteProps {
  id: string;
  value: string;
  onChange: (value: string, selected: LocationOption | null) => void;
  placeholder?: string;
  inputClassName?: string;
}

const KIND_ICONS: Record<
  LocationKind,
  React.ComponentType<{ className?: string }>
> = {
  comuna: MapPin,
  barrio: Compass,
  region: Globe,
};

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const normQuery = normalizeLocationText(query);
  if (!normQuery) return text;

  let normText = "";
  const normIndexToOrig: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const stripped = text[i]
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (let j = 0; j < stripped.length; j += 1) {
      normText += stripped[j];
      normIndexToOrig.push(i);
    }
  }

  const matchStart = normText.indexOf(normQuery);
  if (matchStart === -1) return text;

  const matchEnd = matchStart + normQuery.length - 1;
  const origStart = normIndexToOrig[matchStart];
  const origEnd = normIndexToOrig[matchEnd] + 1;

  return (
    <>
      {text.slice(0, origStart)}
      <span className="font-extrabold text-[#023E8A]">
        {text.slice(origStart, origEnd)}
      </span>
      {text.slice(origEnd)}
    </>
  );
}

export function LocationAutocomplete({
  id,
  value,
  onChange,
  placeholder = "Ej. Providencia, Barrio Italia, Maipú...",
  inputClassName,
}: LocationAutocompleteProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);

  const options = React.useMemo(() => searchLocationOptions(value, 14), [value]);
  const groups = React.useMemo(() => groupLocationOptions(options), [options]);

  const flatItems = React.useMemo(
    () => groups.flatMap((g) => g.items),
    [groups]
  );

  React.useEffect(() => {
    function handleOutsidePointer(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
    };
  }, []);

  function selectOption(option: LocationOption) {
    onChange(option.label, option);
    setOpen(false);
    setHighlightedIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(flatItems.length > 0 ? 0 : -1);
      } else if (flatItems.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(flatItems.length > 0 ? flatItems.length - 1 : -1);
      } else if (flatItems.length > 0) {
        setHighlightedIndex(
          (prev) => (prev - 1 + flatItems.length) % flatItems.length
        );
      }
      return;
    }

    if (e.key === "Enter" && open && highlightedIndex >= 0) {
      const target = flatItems[highlightedIndex];
      if (target) {
        e.preventDefault();
        selectOption(target);
      }
      return;
    }

    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setHighlightedIndex(-1);
    }
  }

  const listboxId = `${id}-listbox`;
  const activeOption =
    highlightedIndex >= 0 ? flatItems[highlightedIndex] : undefined;
  const trimmedValue = value.trim();

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeOption ? `${id}-opt-${activeOption.id}` : undefined
          }
          value={value}
          onFocus={() => {
            setOpen(true);
            setHighlightedIndex(-1);
          }}
          onClick={() => {
            setOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value, null);
            setOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-3.5 pr-9 font-sans text-sm font-medium text-[#0B132B] placeholder:text-[#4A5872]/75 transition-colors duration-200 focus:border-[#0077B6] focus:bg-white focus:outline-none",
            inputClassName
          )}
        />

        {value.length > 0 && (
          <button
            type="button"
            aria-label="Limpiar ubicación"
            onClick={() => {
              onChange("", null);
              setOpen(true);
              setHighlightedIndex(-1);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Sugerencias de ubicación"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 max-h-72 overflow-y-auto rounded-2xl border border-[#ADE8F4] bg-white p-2 text-left shadow-[0_20px_50px_rgba(2,62,138,0.18)] sm:max-h-80"
        >
          {!trimmedValue && (
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#0077B6]">
              Zonas con talleres activos
            </p>
          )}

          {groups.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setHighlightedIndex(-1);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#023E8A] transition-colors hover:bg-[#F7FBFE] cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
              <span>
                Buscar &ldquo;<strong>{trimmedValue}</strong>&rdquo; en talleres disponibles
              </span>
            </button>
          ) : (
            <div className="space-y-2">
              {groups.map((group) => (
                <div key={group.kind}>
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#4A5872]">
                    {group.heading}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((option) => {
                      const flatIdx = flatItems.findIndex(
                        (item) => item.id === option.id
                      );
                      const isHighlighted = flatIdx === highlightedIndex;
                      const Icon = KIND_ICONS[option.kind];

                      return (
                        <button
                          key={option.id}
                          id={`${id}-opt-${option.id}`}
                          type="button"
                          role="option"
                          aria-selected={isHighlighted}
                          onMouseEnter={() => setHighlightedIndex(flatIdx)}
                          onMouseDown={(e) => {
                            // Select before input loses focus
                            e.preventDefault();
                            selectOption(option);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            isHighlighted
                              ? "bg-[#CAF0F8]/70 text-[#023E8A]"
                              : "hover:bg-[#F7FBFE] text-[#0B132B]"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                option.hasActiveWorkshops
                                  ? "bg-[#CAF0F8]/70 text-[#023E8A]"
                                  : "bg-[#F1F5F9] text-[#64748B]"
                              )}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {renderHighlightedText(option.label, value)}
                              </p>
                              <p className="truncate text-[11px] text-[#4A5872]">
                                {option.subtitle}
                              </p>
                            </div>
                          </div>

                          <span
                            className={cn(
                              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                              option.hasActiveWorkshops
                                ? "bg-[#CAF0F8] text-[#023E8A]"
                                : "bg-[#F1F5F9] text-[#64748B]"
                            )}
                          >
                            {option.hasActiveWorkshops
                              ? "Con talleres"
                              : "Próximamente"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
