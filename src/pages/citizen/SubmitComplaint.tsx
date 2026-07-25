import { useState, useEffect, useRef, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Bot, FileText, MapPin, Sparkles, Loader2, CheckCircle2, 
  Layers, AlertTriangle, ArrowRight, Camera, Upload, X 
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useDepartments } from "../../hooks/queries";
import { submitComplaint, type SubmitResult } from "../../lib/complaintService";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader, PriorityBadge } from "../../components/ui/Badges";
import { supabase } from "../../lib/supabase"; // Adjust path if needed

type Step = "form" | "analyzing" | "result";

export default function SubmitComplaint() {
  const { user, profile } = useAuth();
  const { data: departments } = useDepartments();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("form");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [ward, setWard] = useState("");
  
  // Image Upload States
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [analyzingProgress, setAnalyzingProgress] = useState(0);

  // Auto-populate ward from the user's profile
  useEffect(() => {
    if (profile?.ward) {
      setWard(profile.ward);
    }
  }, [profile]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not available");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationAddress(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        toast.success("Location captured");
      },
      () => toast.error("Could not get location")
    );
  };

  // Handle Photo Selection
  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) { // 5MB limit check
        toast.error("Image size must be under 5MB");
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemovePhoto = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  // Helper function to upload photo to Supabase Storage
  const uploadImageToStorage = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
      const filePath = `complaints/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('complaint-images')
        .upload(filePath, file);

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        toast.error("Failed to upload image, continuing submission...");
        return null;
      }

      const { data: urlData } = supabase.storage
        .from('complaint-images')
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (err) {
      console.error("Upload error:", err);
      return null;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !departments) return;
    if (title.trim().length < 5) {
      toast.error("Title must be at least 5 characters");
      return;
    }
    if (description.trim().length < 10) {
      toast.error("Please provide a more detailed description");
      return;
    }

    setStep("analyzing");
    
    // Animate progress
    for (let i = 0; i <= 60; i += 10) {
      setAnalyzingProgress(i);
      await new Promise((r) => setTimeout(r, 70));
    }

    try {
      let imageUrl: string | null = null;
      
      // Upload image if selected
      if (selectedImage) {
        imageUrl = await uploadImageToStorage(selectedImage);
      }

      for (let i = 70; i <= 100; i += 10) {
        setAnalyzingProgress(i);
        await new Promise((r) => setTimeout(r, 50));
      }

      const res = await submitComplaint(
        {
          title: title.trim(),
          description: description.trim(),
          location_address: locationAddress || null,
          ward: ward || null,
          citizenId: user.id,
          image_url: imageUrl, // Pass image URL to submission service
        },
        departments
      );
      setResult(res);
      setStep("result");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
      setStep("form");
    }
  };

  if (step === "analyzing") {
    return (
      <AppShell mode="citizen">
        <PageHeader title="Submitting complaint" subtitle="AI middleware is analyzing your report…" />
        <div className="card p-10 max-w-xl mx-auto text-center animate-scale-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 mb-5">
            <Bot size={28} className="animate-pulse-soft" />
          </div>
          <h3 className="text-lg font-semibold text-ink-900">AI analysis in progress</h3>
          <p className="mt-1 text-sm text-ink-500">Categorizing · detecting spam · matching duplicates · routing</p>
          <div className="mt-6 h-2 rounded-full bg-ink-100 overflow-hidden">
            <div className="h-full bg-brand-600 transition-all duration-100" style={{ width: `${analyzingProgress}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-400">{analyzingProgress}%</p>
          <div className="mt-6 space-y-2 text-left">
            <AnalysisStep label="Text & image parsing" done={analyzingProgress > 20} />
            <AnalysisStep label="Category & department classification" done={analyzingProgress > 50} />
            <AnalysisStep label="Spam detection" done={analyzingProgress > 70} />
            <AnalysisStep label="Duplicate matching against existing tickets" done={analyzingProgress > 90} />
          </div>
        </div>
      </AppShell>
    );
  }

  if (step === "result" && result) {
    return (
      <AppShell mode="citizen">
        <PageHeader title="Complaint submitted" subtitle="Here's what the AI middleware did with your report." />
        <div className="max-w-2xl mx-auto space-y-5 animate-slide-up">
          {/* Success banner */}
          <div className={`card p-5 ${result.ai.isSpam ? "border-amber-200 bg-amber-50/50" : "border-emerald-200 bg-emerald-50/50"}`}>
            <div className="flex items-start gap-3">
              {result.ai.isSpam ? (
                <AlertTriangle size={22} className="text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="font-semibold text-ink-900">
                  {result.ai.isSpam ? "Flagged for review" : result.newMasterTicket ? "New master ticket created" : "Linked to existing issue"}
                </h3>
                <p className="mt-1 text-sm text-ink-600">
                  Report <span className="font-mono font-semibold">{result.report.report_number}</span>{" "}
                  {result.ai.isSpam
                    ? "was flagged as potential spam and held in the review queue."
                    : result.newMasterTicket
                      ? `created a new master ticket and was routed to ${result.ai.departmentCode}.`
                      : `was merged with an existing master ticket (${result.duplicateOf?.ticketNumber}).`}
                </p>
              </div>
            </div>
          </div>

          {/* AI analysis card */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Bot size={16} /></div>
              <h3 className="font-semibold text-ink-900">AI Analysis</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Category" value={result.ai.category} />
              <Field label="Department" value={result.ai.departmentCode} />
              <Field label="Confidence" value={`${Math.round(result.ai.confidence * 100)}%`} />
              <Field label="Severity" value={<PriorityBadge priority={result.ai.severity} />} />
            </div>
            <div className="mt-4 rounded-xl bg-ink-50 p-3 text-sm text-ink-700">{result.ai.summary}</div>
            {result.duplicateOf && (
              <div className="mt-3 rounded-xl bg-cyan-50 border border-cyan-200 p-3 text-sm text-cyan-800">
                <Layers size={14} className="inline -mt-0.5 mr-1" />
                Matched with <strong>{result.duplicateOf.title}</strong> ({Math.round(result.duplicateOf.score * 100)}% similarity — {result.duplicateOf.reason})
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={() => { setStep("form"); setTitle(""); setDescription(""); setLocationAddress(""); setSelectedImage(null); setImagePreview(null); setResult(null); }} className="btn-secondary">
              File another
            </button>
            <button
              onClick={() => navigate(result.report.master_ticket_id ? `/app/track/${result.report.master_ticket_id}` : "/app/dashboard")}
              className="btn-primary"
            >
              Track status <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell mode="citizen">
      <PageHeader title="File a complaint" subtitle="Describe the issue. Our AI will categorize and route it instantly." />
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
        <div className="card p-5 space-y-4">
          <div>
            <label className="label">Title <span className="text-danger-500">*</span></label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Large pothole near MG Road signal" maxLength={120} required />
          </div>
          
          <div>
            <label className="label">Description <span className="text-danger-500">*</span></label>
            <textarea className="input min-h-[120px] resize-y" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue in detail. When did it start? How bad is it? Any safety risk?" maxLength={1000} required />
            <p className="mt-1 text-xs text-ink-400">{description.length}/1000</p>
          </div>

          {/* ATTACH PHOTO / CAMERA CAPTURE SECTION */}
          <div>
            <label className="label">Attach Photo <span className="text-xs text-ink-400 font-normal">(Optional)</span></label>
            
            {imagePreview ? (
              <div className="relative inline-block mt-2">
                <img 
                  src={imagePreview} 
                  alt="Complaint Preview" 
                  className="h-40 w-auto rounded-xl border border-ink-200 object-cover shadow-sm"
                />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full shadow hover:bg-rose-600 transition"
                  title="Remove Photo"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="flex gap-3 mt-1">
                {/* File Upload Input */}
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleImageChange} 
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary !px-4 flex items-center gap-2"
                >
                  <Upload size={16} /> Choose Photo
                </button>

                {/* Camera Input (Opens phone camera directly) */}
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment" 
                  ref={cameraInputRef} 
                  onChange={handleImageChange} 
                  className="hidden" 
                />
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="btn-secondary !px-4 flex items-center gap-2 text-brand-600 border-brand-200 bg-brand-50/50 hover:bg-brand-50"
                >
                  <Camera size={16} /> Take Photo
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Location</label>
              <div className="flex gap-2">
                <input className="input" value={locationAddress} onChange={(e) => setLocationAddress(e.target.value)} placeholder="Address or landmark" />
                <button type="button" onClick={handleGeolocate} className="btn-secondary !px-3" title="Use my location">
                  <MapPin size={16} />
                </button>
              </div>
            </div>
            <div>
              <label className="label">Ward</label>
              <input className="input" value={ward} onChange={(e) => setWard(e.target.value)} placeholder="e.g. Ward 12" />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-brand-50 border border-brand-200 p-4 flex items-start gap-3">
          <Sparkles size={18} className="text-brand-600 shrink-0 mt-0.5" />
          <p className="text-sm text-brand-800">
            On submit, the AI middleware will: (1) categorize your complaint, (2) check for spam, (3) match against existing tickets, and (4) route it to the right department.
          </p>
        </div>

        <div className="flex gap-3">
          <Link to="/app/dashboard" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={!departments} className="btn-primary">
            <FileText size={16} /> Submit & analyze
          </button>
        </div>
      </form>
    </AppShell>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink-900">{value}</p>
    </div>
  );
}

function AnalysisStep({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {done ? <CheckCircle2 size={15} className="text-emerald-500" /> : <Loader2 size={15} className="text-ink-300 animate-spin" />}
      <span className={done ? "text-ink-700" : "text-ink-400"}>{label}</span>
    </div>
  );
}