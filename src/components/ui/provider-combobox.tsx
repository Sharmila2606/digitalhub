"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronDown, PlusCircle, Search, X } from "lucide-react";
import { Input } from "@/components/ui/primitives";

export type ProviderComboboxProps = {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
};

export function ProviderCombobox({
  value,
  onChange,
  options,
  placeholder = "Type or search provider...",
}: ProviderComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    return options
      .map((option) => option.trim())
      .filter((option) => {
        const key = option.toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [options]);
  const trimmedQuery = query.trim();
  const filteredOptions = uniqueOptions.filter((option) =>
    option.toLowerCase().includes(trimmedQuery.toLowerCase()),
  );
  const displayOptions =
    filteredOptions.length > 0 ? filteredOptions : uniqueOptions;
  const hasExactMatch = uniqueOptions.some(
    (option) => option.toLowerCase() === trimmedQuery.toLowerCase(),
  );
  const canCreate = Boolean(trimmedQuery) && !hasExactMatch;
  const itemCount = displayOptions.length + Number(canCreate);
  const activeDescendant =
    open && itemCount > 0
      ? canCreate && activeIndex === 0
        ? `${listboxId}-create`
        : `${listboxId}-option-${activeIndex - Number(canCreate)}`
      : undefined;

  const close = (selectedValue = value) => {
    setOpen(false);
    setQuery(selectedValue);
    setActiveIndex(0);
  };

  const choose = (option: string) => {
    onChange(option);
    close(option);
  };

  const clearValue = () => {
    onChange("");
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setQuery("");
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex((current) =>
        Math.max(
          0,
          Math.min(
            itemCount - 1,
            current + (event.key === "ArrowDown" ? 1 : -1),
          ),
        ),
      );
    } else if (event.key === "Enter" && open && itemCount > 0) {
      event.preventDefault();
      if (canCreate && activeIndex === 0) {
        choose(trimmedQuery);
      } else {
        const optionIndex = activeIndex - Number(canCreate);
        if (filteredOptions[optionIndex]) choose(filteredOptions[optionIndex]);
      }
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    }
  };

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setQuery(value);
          setActiveIndex(0);
        }
      }}
    >
      <PopoverPrimitive.Anchor asChild>
        <div className="relative w-full">
          <Input
            ref={inputRef}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeDescendant}
            type="text"
            autoComplete="off"
            value={query}
            placeholder={placeholder}
            className="border-slate-200 bg-white pl-9 pr-16 dark:border-slate-800 dark:bg-slate-900"
            onFocus={() => {
              setQuery("");
              setActiveIndex(0);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
          />
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          {Boolean(open ? query : value) && (
            <button
              type="button"
              aria-label="Clear provider search"
              className="absolute right-8 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              onMouseDown={(event) => event.preventDefault()}
              onClick={clearValue}
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            aria-label="Show all providers"
            aria-expanded={open}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          side="bottom"
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="z-[100] w-[var(--radix-popover-trigger-width)] rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-800 dark:bg-slate-900"
        >
          <div
            id={listboxId}
            role="listbox"
            className="max-h-64 overflow-y-auto"
          >
            {canCreate && (
              <button
                id={`${listboxId}-create`}
                type="button"
                role="option"
                aria-selected={activeIndex === 0}
                className="flex w-full items-center justify-between gap-3 rounded-lg bg-blue-50/80 px-3 py-2.5 text-left text-sm text-blue-600 hover:bg-blue-100/80 dark:bg-blue-950/50 dark:text-blue-400 dark:hover:bg-blue-950"
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(0)}
                onClick={() => choose(trimmedQuery)}
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <PlusCircle className="size-4 shrink-0" />
                  <span className="truncate">
                    Create &amp; use &quot;{trimmedQuery}&quot;
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                  New provider
                </span>
              </button>
            )}
            <p className="px-3 pb-1 pt-3 text-[11px] font-semibold tracking-wider text-slate-400">
              SAVED &amp; POPULAR PROVIDERS
            </p>
            {displayOptions.map((option, index) => {
              const itemIndex = index + Number(canCreate);
              const isSelected = option.toLowerCase() === value.toLowerCase();
              return (
                <button
                  id={`${listboxId}-option-${index}`}
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-200 ${activeIndex === itemIndex ? "bg-slate-100 dark:bg-slate-800" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(itemIndex)}
                  onClick={() => choose(option)}
                >
                  {option}
                  {isSelected && (
                    <Check className="size-4 text-blue-600 dark:text-blue-400" />
                  )}
                </button>
              );
            })}
            {displayOptions.length === 0 && (
              <p className="px-2.5 py-2 text-sm text-slate-500 dark:text-slate-400">
                No providers found.
              </p>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
