"use client";
import React, { useEffect, useState, useCallback, useId, memo } from "react";
import { Check, Search, X } from "lucide-react";
import { API_HOST_URL, reqOptions } from "../lib";
import { SearchObjectItemType } from "@/types";
import { buildSearchUrl, displayTextFor, flattenSelectedArray, isSameItem, toggleSelection } from "./searchObjectsUtils";

export { flattenSelectedArray } from "./searchObjectsUtils";

interface SearchObjectsFromDBProps<T extends SearchObjectItemType = SearchObjectItemType> {
  label: string | null;
  token: string;
  handle: string;
  /**
   * Legacy setter. Always called with a plain array (never an updater), so a
   * `useState` setter or a plain function both work.
   */
  setSelected?: React.Dispatch<React.SetStateAction<T[]>> | ((next: T[]) => void);
  /** Called with the next selection (a new array) after every change. */
  onChange?: (next: T[]) => void;
  options?: T[];
  appLabel?: string;
  modelName?: string;
  filterChannel?: boolean;
  limitQuery?: number;
  /** Max selectable items; 0 = unlimited, 1 = single select. */
  limitSelect?: number;
  keyName?: string;
  placeholder?: string;
  searchUrl?: string;
  selected: T[];
  err?: boolean;
  required?: boolean;
  /** URL to fetch the initial default display list on mount and after search is cleared */
  defaultUrl?: string;
  /** Disable searching and changes. */
  disabled?: boolean;
}

/**
 * Search records and pick one or more. Selected items show as chips with a
 * count; results are a tick list (click again to untick). Fits narrow panels:
 * rows truncate instead of overflowing.
 * @example
 * ```tsx
 * <SearchObjectsFromDB<UserType>
 *   label="Owners"
 *   token={authToken}
 *   handle={channelHandle}
 *   keyName="display_name"
 *   selected={owners}
 *   onChange={setOwners}
 *   limitSelect={5}
 * />
 * ```
 */
function SearchObjectsFromDB<T extends SearchObjectItemType = SearchObjectItemType>({
  label,
  token,
  handle,
  selected,
  setSelected,
  onChange,
  appLabel,
  modelName,
  filterChannel = false,
  limitQuery = 5,
  limitSelect = 0,
  options,
  keyName = "title",
  placeholder = "Search by Username or Email",
  searchUrl,
  err = false,
  required = false,
  defaultUrl,
  disabled = false,
}: SearchObjectsFromDBProps<T>): JSX.Element {
  const uid = useId();
  const [input, setInput] = useState<string>("");
  const [data, setData] = useState<SearchObjectItemType[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const chosen = flattenSelectedArray(selected);
  const atLimit = limitSelect > 1 && chosen.length >= limitSelect;

  useEffect(() => {
    if (!defaultUrl) setData(options || []);
  }, [options, defaultUrl]);

  const fetchDefaultData = useCallback(async (): Promise<void> => {
    if (!defaultUrl) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(defaultUrl, reqOptions("GET", null, token));
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const body = await response.json();
      setData(body.results || body || []);
    } catch (e) {
      console.error("SearchObjectsFromDB: could not load the default list:", e instanceof Error ? e.message : e);
      setData(options || []);
    } finally {
      setIsLoading(false);
    }
  }, [defaultUrl, token, options]);

  useEffect(() => {
    if (defaultUrl) fetchDefaultData();
  }, [defaultUrl, fetchDefaultData]);

  const handleSearch = useCallback(async (): Promise<void> => {
    if (disabled) return;
    setIsLoading(true);
    setError(null);
    const url = buildSearchUrl({ input, searchUrl, apiHost: API_HOST_URL, handle, appLabel, modelName, filterChannel, limitQuery });
    try {
      const response = await fetch(url, reqOptions("GET", null, token));
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const body = await response.json();
      const results = body.results || [];
      // With defaultUrl show only the search results; otherwise merge with the static options.
      setData(defaultUrl ? results : [...results, ...(options || [])]);
      setSearched(true);
    } catch (e) {
      console.error("SearchObjectsFromDB: search failed:", e instanceof Error ? e.message : e);
      setError("Search failed. Check your connection and try again.");
      setData(defaultUrl ? [] : [...(options || [])]);
    } finally {
      setIsLoading(false);
    }
  }, [disabled, input, searchUrl, handle, appLabel, modelName, filterChannel, limitQuery, token, defaultUrl, options]);

  const clearSearch = useCallback((): void => {
    setInput("");
    setError(null);
    setSearched(false);
    if (defaultUrl) fetchDefaultData();
    else setData([...(options || [])]);
  }, [defaultUrl, fetchDefaultData, options]);

  const commit = (next: T[]) => {
    onChange?.(next);
    (setSelected as ((n: T[]) => void) | undefined)?.(next);
  };

  const pick = (option: T, remove = false) => {
    if (disabled || !option || (option.id == null && !option.username)) return;
    commit(toggleSelection(selected, option, limitSelect, remove));
  };

  const isSelected = (option: SearchObjectItemType) => chosen.some((item) => isSameItem(item, option));
  const countText = limitSelect > 1 ? `${chosen.length} of ${limitSelect} selected` : `${chosen.length} selected`;

  return (
    <div className={`ihub-react-search-container ihub-sodb${disabled ? " is-disabled" : ""}`}>
      {(label || chosen.length > 0) && (
        <div className="ihub-sodb-head">
          {label && (
            <label className="ihub-sodb-label" htmlFor={`${uid}-q`}>
              {label} {required && <span className="ihub-required">*</span>}
            </label>
          )}
          {chosen.length > 0 && limitSelect !== 1 && <span className="ihub-sodb-count">{countText}</span>}
        </div>
      )}

      {chosen.length > 0 && (
        <ul className="ihub-sodb-chips ihub-selected-options" aria-label="Selected">
          {chosen.map((item, index) => {
            const text = displayTextFor(item, keyName, index);
            return (
              <li key={String(item.id ?? item.username ?? index)} className="ihub-sodb-chip">
                <span className="ihub-sodb-chip-text" title={text}>{text}</span>
                {!disabled && (
                  <button type="button" className="ihub-sodb-chip-remove" aria-label={`Remove ${text}`} onClick={() => pick(item as T, true)}>
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="ihub-sodb-search">
        <Search size={16} className="ihub-sodb-search-icon" aria-hidden="true" />
        <input
          id={`${uid}-q`}
          type="search"
          placeholder={placeholder}
          value={input}
          disabled={disabled}
          required={required && !chosen.length}
          aria-invalid={err || undefined}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSearch();
            }
          }}
        />
        {input && (
          <button type="button" className="ihub-sodb-icon-btn" aria-label="Clear search" onClick={clearSearch}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="ihub-sodb-search-btn" disabled={disabled || isLoading} onClick={handleSearch}>
          {isLoading ? "Searching" : "Search"}
        </button>
      </div>

      {error && <p className="ihub-sodb-error" role="alert">{error}</p>}
      {atLimit && <p className="ihub-sodb-hint">Limit reached. Remove one to pick another.</p>}

      {data.length > 0 && (
        <>
          {searched && <p className="ihub-sodb-hint">{data.length} {data.length === 1 ? "result" : "results"}</p>}
          <ul className="ihub-sodb-results" role="listbox" aria-multiselectable={limitSelect !== 1} aria-label={label || "Results"}>
            {data.map((option, index) => {
              const on = isSelected(option);
              const text = displayTextFor(option, keyName, index);
              const blocked = !on && atLimit;
              return (
                <li key={String(option.id ?? option.username ?? index)} role="option" aria-selected={on}>
                  <button
                    type="button"
                    className={`ihub-sodb-row${on ? " is-selected" : ""}`}
                    disabled={disabled || blocked}
                    title={text}
                    onClick={() => pick(option as T)}
                  >
                    <span className="ihub-sodb-tick" aria-hidden="true">{on && <Check size={14} />}</span>
                    <span className="ihub-sodb-row-text">{text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {!isLoading && !error && data.length === 0 && (
        <p className="ihub-sodb-empty">{searched ? `No matches for "${input.trim()}"` : "Search to find options"}</p>
      )}

      {err && <p className="ihub-sodb-error">This field is required</p>}
    </div>
  );
}

export default memo(SearchObjectsFromDB) as typeof SearchObjectsFromDB;
