// Composants squelettes (Shimmer Skeleton Loaders) calqués sur les vues d'EasyMedic
import React from 'react';

export function SkeletonBlock({ className = '' }) {
  return <div className={`skeleton-shimmer rounded-xl ${className}`} aria-hidden="true" />;
}

export function SkeletonDoctorGrid({ count = 6 }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-busy="true"
      aria-label="Chargement des praticiens"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={`skel-doc-${index}`}
          className="clinical-card rounded-2xl overflow-hidden flex flex-col justify-between"
        >
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3.5">
              <SkeletonBlock className="w-12 h-12 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-3 w-1/2" />
              </div>
            </div>
            <SkeletonBlock className="h-6 w-28 rounded-full" />
            <div className="space-y-2 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
              <SkeletonBlock className="h-3.5 w-5/6" />
              <SkeletonBlock className="h-3.5 w-2/3" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <SkeletonBlock className="h-14" />
              <SkeletonBlock className="h-14" />
            </div>
          </div>
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <SkeletonBlock className="h-8 w-36 rounded-lg" />
            <SkeletonBlock className="h-5 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonAppointmentsList({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true" aria-label="Chargement des rendez-vous">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={`skel-rdv-${index}`}
          className="clinical-card rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <SkeletonBlock className="h-7 w-24 rounded-lg" />
              <SkeletonBlock className="h-7 w-28 rounded-lg" />
              <SkeletonBlock className="h-7 w-20 rounded-full" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="h-3 w-36" />
              </div>
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-44" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
            </div>
            <SkeletonBlock className="h-9 w-full rounded-xl" />
          </div>
          <SkeletonBlock className="h-9 w-24 rounded-xl shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonPatientsTable({ rows = 5 }) {
  return (
    <div
      className="clinical-card rounded-2xl overflow-hidden"
      aria-busy="true"
      aria-label="Recherche des patients"
    >
      <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 grid grid-cols-5 gap-4">
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-3 w-28" />
        <SkeletonBlock className="h-3 w-16 ml-auto" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={`skel-pat-${index}`} className="px-6 py-4 grid grid-cols-5 gap-4 items-center">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="w-9 h-9 rounded-xl shrink-0" />
              <SkeletonBlock className="h-4 w-28" />
            </div>
            <SkeletonBlock className="h-6 w-24 rounded-md" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-3.5 w-36" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
            <SkeletonBlock className="h-3.5 w-24" />
            <SkeletonBlock className="h-8 w-28 rounded-lg ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonDossierCard() {
  return (
    <div
      className="clinical-card rounded-2xl overflow-hidden"
      aria-busy="true"
      aria-label="Chargement du dossier médical"
    >
      <div className="p-6 sm:p-8 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SkeletonBlock className="w-16 h-16 rounded-2xl shrink-0" />
          <div className="space-y-2">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-3.5 w-56" />
          </div>
        </div>
        <SkeletonBlock className="h-14 w-40 rounded-xl" />
      </div>
      <div className="p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-20" />
          <SkeletonBlock className="h-20" />
        </div>
        <SkeletonBlock className="h-28 rounded-2xl" />
        <SkeletonBlock className="h-28 rounded-2xl" />
      </div>
    </div>
  );
}

export function SkeletonAgendaTable({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100" aria-busy="true" aria-label="Chargement de l'agenda">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={`skel-ag-${index}`}
          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 flex-1">
            <SkeletonBlock className="h-7 w-28 rounded-lg shrink-0" />
            <div className="space-y-1.5 flex-1">
              <SkeletonBlock className="h-4 w-44" />
              <SkeletonBlock className="h-3 w-32" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-7 w-24 rounded-full" />
            <SkeletonBlock className="h-8 w-36 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonConsultationsList({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true" aria-label="Chargement des consultations">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={`skel-cons-${index}`}
          className="clinical-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <SkeletonBlock className="h-6 w-24 rounded-full" />
              <SkeletonBlock className="h-6 w-24 rounded-md" />
              <SkeletonBlock className="h-4 w-36" />
            </div>
            <SkeletonBlock className="h-5 w-72 max-w-full" />
            <SkeletonBlock className="h-4 w-96 max-w-full" />
          </div>
          <SkeletonBlock className="h-10 w-36 rounded-xl shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonOrdonnanceSheet() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 w-full" aria-busy="true">
      <div className="clinical-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <SkeletonBlock className="h-10 w-44" />
        <SkeletonBlock className="h-10 w-52" />
      </div>
      <div className="clinical-card rounded-2xl p-8 sm:p-12 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="w-10 h-10 rounded-lg" />
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-48" />
              <SkeletonBlock className="h-3 w-32" />
            </div>
          </div>
          <div className="space-y-2 sm:items-end flex flex-col">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-3 w-36" />
          </div>
        </div>
        <SkeletonBlock className="h-24 rounded-xl" />
        <div className="space-y-4">
          <SkeletonBlock className="h-6 w-56" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonSlotsGrid({ count = 10 }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonBlock key={`skel-slot-${index}`} className="h-11 rounded-xl" />
      ))}
    </div>
  );
}

export function SkeletonAvailabilityList({ count = 3 }) {
  return (
    <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden" aria-busy="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={`skel-avail-${index}`} className="px-4 py-3 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-7 w-24 rounded-lg" />
            <SkeletonBlock className="h-4 w-28" />
          </div>
          <SkeletonBlock className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
