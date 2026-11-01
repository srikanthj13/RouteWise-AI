import { travelerProfiles } from "../../data/indianCities";

function TravelerProfileSelector({ value, onChange }) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium text-slate-800">Traveler style</p>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Personalized</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-4">
        {travelerProfiles.map((profile) => {
          const active = profile.value === value;
          return (
            <button
              key={profile.value}
              type="button"
              onClick={() => onChange(profile.value)}
              className={`rounded-[18px] border p-4 text-left transition ${
                active
                  ? "border-transparent bg-[linear-gradient(135deg,_#0f172a,_#0369a1)] text-white shadow-[0_14px_34px_rgba(15,23,42,0.14)]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <p className="text-sm font-semibold">{profile.label}</p>
              <p className={`mt-2 text-xs leading-6 ${active ? "text-slate-200" : "text-slate-500"}`}>
                {profile.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default TravelerProfileSelector;
