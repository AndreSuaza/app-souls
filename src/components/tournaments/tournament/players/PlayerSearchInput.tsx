"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import clsx from "clsx";
import Image from "next/image";
import { IoSearch } from "react-icons/io5";
import { searchUsersAction } from "@/actions";
import { UserSummaryInterface } from "@/interfaces";
import { getAvatarUrl } from "@/utils/avatar-image";

export type PlayerSearchInputProps = {
  existingPlayersIds: string[]; // IDs de jugadores ya inscritos
  onSelectUser: (user: UserSummaryInterface) => void;
  disabled?: boolean;
  disabledMessage?: string;
  additionalUser?: UserSummaryInterface;
};

export const PlayerSearchInput = ({
  existingPlayersIds,
  onSelectUser,
  additionalUser,
  disabled = false,
  disabledMessage = "El torneo ya finalizo",
}: PlayerSearchInputProps) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [results, setSuggestions] = useState<UserSummaryInterface[]>([]);
  const term = query.trim().toLocaleLowerCase();
  const includeAdditional = additionalUser && term && !existingPlayersIds.includes(additionalUser.id) &&
    [additionalUser.nickname, [additionalUser.name, additionalUser.lastname].filter(Boolean).join(" ")]
      .some((name) => name.toLocaleLowerCase().includes(term));
  const suggestions = includeAdditional
    ? [additionalUser, ...results.filter((user) => user.id !== additionalUser.id)].slice(0, 10)
    : results;

  const containerRef = useRef<HTMLDivElement>(null);

  const runSearch = useCallback(
    async (value: string) => {
      if (disabled) return;
      const search = value.trim();
      if (search.length < 1) {
        setSuggestions([]);
        setShowDropdown(false);
        return;
      }

      setLoading(true);

      const results = await searchUsersAction({ search });
      const filtered = results.filter(
        (u) => !existingPlayersIds.includes(u.id),
      );

      setSuggestions(filtered);
      setLoading(false);
      setShowDropdown(true);
    },
    [existingPlayersIds, disabled],
  );

  // Debounce para busqueda 300ms
  useEffect(() => {
    if (disabled) return;
    const timeout = setTimeout(() => {
      runSearch(query);
    }, 300);

    return () => clearTimeout(timeout);
  }, [query, runSearch, disabled]);

  useEffect(() => {
    if (!disabled) return;
    setShowDropdown(false);
    setSuggestions([]);
    setHighlightedIndex(-1);
  }, [disabled]);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cuando se selecciona un usuario
  function handleSelect(user: { id: string; nickname: string }) {
    if (disabled) return;
    onSelectUser(user);
    setSuggestions([]);
    setShowDropdown(false);
  }

  // Navegación con flechas
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0) {
        handleSelect(suggestions[highlightedIndex]);
      }
    }
  }

  return (
    <div ref={containerRef} className="relative mb-4">
      <div className="relative">
        {/* Ícono buscar */}
        <IoSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />

        {/* Input */}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={clsx(
            "w-full rounded-lg border border-tournament-dark-accent bg-white py-1 pl-8 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-1 focus:ring-purple-600/30 dark:border-tournament-dark-border dark:bg-tournament-dark-surface dark:text-white dark:placeholder:text-slate-500",
            disabled && "cursor-not-allowed opacity-60",
          )}
          placeholder={
            disabled ? disabledMessage : "Escribe el nombre o nickname"
          }
          onFocus={() => {
            if (disabled) return;
            if (query.trim().length > 0) {
              runSearch(query);
            }
          }}
        />
      </div>

      {/* Botón limpiar */}
      {!disabled && query.length > 0 && (
        <button
          onClick={() => setQuery("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          ✕
        </button>
      )}

      {/* Dropdown */}
      {!disabled && showDropdown && (
        <div className="absolute left-0 top-full mt-1 w-full rounded-lg border border-tournament-dark-accent bg-white text-slate-900 shadow-lg z-20 max-h-56 overflow-auto dark:border-tournament-dark-border dark:bg-tournament-dark-surface dark:text-slate-100">
          {/* Loading */}
          {loading && (
            <div className="px-3 py-2 text-sm text-slate-500 italic dark:text-slate-400">
              Buscando...
            </div>
          )}

          {/* No results */}
          {!loading && suggestions.length === 0 && (
            <div className="px-3 py-2 text-sm text-red-500 dark:text-red-400">
              No hay jugadores disponibles
            </div>
          )}

          {/* Results */}
          {!loading &&
            suggestions.length > 0 &&
            suggestions.map((user, index) => (
              <div
                key={user.id}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => handleSelect(user)}
                className={clsx(
                  "px-3 py-2 cursor-pointer flex items-center gap-3",
                  highlightedIndex === index
                    ? "bg-purple-600/10 dark:bg-purple-600/20"
                    : "hover:bg-slate-100 dark:hover:bg-tournament-dark-muted",
                )}
              >
                {/* Avatar */}
                <Image
                  src={getAvatarUrl(user.image)}
                  alt={user.nickname}
                  title={user.nickname}
                  width={32}
                  height={32}
                  className="w-8 h-8 rounded-full object-cover border border-tournament-dark-accent dark:border-tournament-dark-border"
                />

                {/* Info */}
                <div className="flex flex-col">
                  <span className="font-semibold leading-tight">
                    {user.nickname}
                  </span>

                  {(user.name || user.lastname) && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {[user.name, user.lastname].filter(Boolean).join(" ")}
                    </span>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
