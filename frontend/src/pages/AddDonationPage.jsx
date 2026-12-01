import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  ShieldAlert,
  CheckCircle2,
  Wand2,
  Utensils,
  Shirt,
  BookOpen,
  Armchair,
  Package,
  ArrowRight,
  ArrowLeft,
  X,
  MapPin,
  Image as ImageIcon,
  PartyPopper,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner, StatusBadge, Tooltip, CategoryLabel } from '../components/UIState';

const CATEGORIES = [
  {
    slug: 'food',
    name: 'Food & Groceries',
    icon: Utensils,
    desc: 'Sealed pantry staples, grains, and fresh produce.',
  },
  {
    slug: 'clothing',
    name: 'Clothing',
    icon: Shirt,
    desc: 'Clean winter wear, blankets, shirts, shoes, and bags.',
  },
  {
    slug: 'books',
    name: 'Books & Education',
    icon: BookOpen,
    desc: 'School textbooks, storybooks, notebooks, and stationery.',
  },
  {
    slug: 'furniture',
    name: 'Furniture & Home',
    icon: Armchair,
    desc: 'Study desks, chairs, utensils, and working appliances.',
  },
  {
    slug: 'essentials',
    name: 'Daily Essentials',
    icon: Package,
    desc: 'Hygiene kits, personal care, and household basics.',
  },
];

const WIZARD_STEPS = [
  { id: 1, label: 'Category' },
  { id: 2, label: 'Item Details' },
  { id: 3, label: 'Photographs' },
  { id: 4, label: 'Pickup Location' },
  { id: 5, label: 'Review & Publish' },
];

export default function AddDonationPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const initialCat = searchParams.get('category') || 'clothing';

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(editId ? 2 : 1);
  const [publishedListing, setPublishedListing] = useState(null);
  const [publishedMessage, setPublishedMessage] = useState('');

  const [categorySlug, setCategorySlug] = useState(
    CATEGORIES.some((c) => c.slug === initialCat) ? initialCat : 'clothing'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState(initialCat === 'food' ? 'Sealed & Unopened' : 'Good');
  const [quantityTotal, setQuantityTotal] = useState(1);
  const [unit, setUnit] = useState('items');
  const [locationCity, setLocationCity] = useState(user?.profile?.city || '');
  const [locationArea, setLocationArea] = useState('');
  const [pickupNotes, setPickupNotes] = useState('');

  // Food fields
  const [expiryDate, setExpiryDate] = useState('');
  const [packagingStatus, setPackagingStatus] = useState('Factory sealed');
  const [storageConditions, setStorageConditions] = useState('');
  const [foodSafetyConfirmed, setFoodSafetyConfirmed] = useState(false);

  // Category-specific metadata
  const [metadata, setMetadata] = useState({});
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);

  // AI states
  const [aiClassify, setAiClassify] = useState(null);
  const [aiQuality, setAiQuality] = useState(null);
  const [aiFoodCheck, setAiFoodCheck] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const filePreviews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(file) : '',
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      filePreviews.forEach((p) => {
        if (p.url && typeof URL !== 'undefined' && URL.revokeObjectURL) {
          URL.revokeObjectURL(p.url);
        }
      });
    };
  }, [filePreviews]);

  useEffect(() => {
    if (!editId) return;
    apiFetch(`/api/listings/${editId}`)
      .then((res) => {
        const l = res.listing;
        setCategorySlug(l.categorySlug);
        setTitle(l.title);
        setDescription(l.description);
        setCondition(l.condition);
        setQuantityTotal(l.quantityTotal);
        setUnit(l.unit);
        setLocationCity(l.locationCity);
        setLocationArea(l.locationArea);
        setPickupNotes(l.pickupNotes || '');
        setExpiryDate(l.expiryDate ? l.expiryDate.slice(0, 10) : '');
        setPackagingStatus(l.packagingStatus || 'Factory sealed');
        setStorageConditions(l.storageConditions || '');
        setFoodSafetyConfirmed(Boolean(l.foodSafetyConfirmed));
        setMetadata(l.metadata || {});
      })
      .catch((err) => setError(err.message));
  }, [editId]);

  const updateMeta = (key, value) => {
    setMetadata((prev) => ({ ...prev, [key]: value }));
  };

  const addSelectedFiles = (incoming) => {
    const valid = Array.from(incoming || []).filter((f) => {
      const okType = /image\/(jpeg|jpg|png|webp)/i.test(f.type) || /\.(jpg|jpeg|png|webp)$/i.test(f.name);
      const okSize = f.size <= 5 * 1024 * 1024;
      if (!okType) showToast(`${f.name}: Please choose JPG, PNG, or WebP.`, 'error');
      if (!okSize) showToast(`${f.name}: File exceeds 5 MB limit.`, 'error');
      return okType && okSize;
    });
    setFiles((prev) => [...prev, ...valid].slice(0, 5));
  };

  const removeFileAt = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateStep = (targetStep) => {
    setError('');
    if (targetStep === 2) {
      if (title.trim().length < 3) {
        setError('Please enter an item title (at least 3 characters).');
        return false;
      }
      if (description.trim().length < 10) {
        setError('Please add a clear description (at least 10 characters).');
        return false;
      }
      if (Number(quantityTotal) < 1) {
        setError('Quantity must be at least 1.');
        return false;
      }
      if (categorySlug === 'food') {
        if (!expiryDate) {
          setError('Please enter an expiry or best-before date for food items.');
          return false;
        }
        if (storageConditions.trim().length < 3) {
          setError('Please specify food storage conditions.');
          return false;
        }
        if (!foodSafetyConfirmed) {
          setError('Please confirm the food safety attestation checkbox before continuing.');
          return false;
        }
      }
    }
    if (targetStep === 4) {
      if (locationCity.trim().length < 2 || locationArea.trim().length < 2) {
        setError('Please provide both your city and general locality / area.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const goBack = () => {
    setError('');
    setStep((s) => Math.max(editId ? 2 : 1, s - 1));
  };

  const runClassificationAI = async () => {
    setAiLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/ai/classify', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          imageName: files[0]?.name || '',
        }),
      });
      setAiClassify(res);
      showToast('Classification Agent generated suggestions for your confirmation.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const applyClassification = () => {
    if (!aiClassify) return;
    setCategorySlug(aiClassify.categorySlug);
    if (aiClassify.extractedAttributes) {
      setMetadata((prev) => ({ ...prev, ...aiClassify.extractedAttributes }));
    }
    showToast('AI category suggestion confirmed by you.', 'success');
  };

  const runQualityAI = async () => {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/improve-listing', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          categorySlug,
          condition,
          locationCity,
          locationArea,
        }),
      });
      setAiQuality(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const runFoodSafetyAI = async () => {
    setAiLoading(true);
    try {
      const res = await apiFetch('/api/ai/food-check', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          expiryDate,
          storageConditions,
          packagingStatus,
        }),
      });
      setAiFoodCheck(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(2) || !validateStep(4)) return;
    setError('');
    setSubmitting(true);

    try {
      if (editId) {
        const res = await apiFetch(`/api/listings/${editId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title,
            description,
            condition,
            quantityTotal: Number(quantityTotal),
            unit,
            locationCity,
            locationArea,
            pickupNotes,
            expiryDate: categorySlug === 'food' ? expiryDate : null,
            storageConditions: categorySlug === 'food' ? storageConditions : null,
            packagingStatus: categorySlug === 'food' ? packagingStatus : null,
            metadata,
          }),
        });
        showToast('Listing updated successfully.', 'success');
        navigate(`/donations/${res.listing.id}`);
      } else {
        const formData = new FormData();
        formData.append('categorySlug', categorySlug);
        formData.append('title', title);
        formData.append('description', description);
        formData.append('condition', condition);
        formData.append('quantityTotal', String(quantityTotal));
        formData.append('unit', unit);
        formData.append('locationCity', locationCity);
        formData.append('locationArea', locationArea);
        formData.append('pickupNotes', pickupNotes);
        formData.append('metadata', JSON.stringify(metadata));

        if (categorySlug === 'food') {
          formData.append('expiryDate', expiryDate);
          formData.append('packagingStatus', packagingStatus);
          formData.append('storageConditions', storageConditions);
          formData.append('foodSafetyConfirmed', String(foodSafetyConfirmed));
        }

        files.forEach((f) => formData.append('images', f));

        const res = await apiFetch('/api/listings', {
          method: 'POST',
          body: formData,
        });
        setPublishedListing(res.listing);
        setPublishedMessage(res.message || 'Donation published successfully!');
        showToast(res.message || 'Donation published!', res.listing.status === 'FLAGGED' ? 'info' : 'success');
      }
    } catch (err) {
      setError(err.message || 'Could not save donation listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (publishedListing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="card-surface overflow-hidden p-8 text-center shadow-lift sm:p-12 animate-fade-in-up">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-mint text-forest">
            <PartyPopper className="h-8 w-8 text-amberink" />
          </div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[2px] text-amberink">
            {publishedListing.status === 'FLAGGED' ? 'Submitted for Safety Review' : 'Published to Marketplace'}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
            Thank you for sharing!
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink/75">
            {publishedMessage}
          </p>

          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-line bg-cream/70 p-4 text-left text-xs">
            <div className="flex items-center justify-between">
              <CategoryLabel slug={publishedListing.categorySlug} />
              <StatusBadge status={publishedListing.status} />
            </div>
            <p className="mt-2 font-serif text-lg text-darkgreen">{publishedListing.title}</p>
            <p className="mt-1 text-ink/70">
              {publishedListing.quantityTotal} {publishedListing.unit} · {publishedListing.locationArea}, {publishedListing.locationCity}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={`/donations/${publishedListing.id}`} className="btn-primary text-xs">
              View Donation Page
            </Link>
            <Link to="/dashboard" className="btn-secondary text-xs">
              Go to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => {
                setPublishedListing(null);
                setTitle('');
                setDescription('');
                setFiles([]);
                setStep(1);
              }}
              className="btn-accent text-xs"
            >
              Donate Another Item
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((step / WIZARD_STEPS.length) * 100);

  return (
    <div className="bg-cream/40">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
            {editId ? 'Edit Donation Listing' : 'Guided 5-Step Donation'}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
            {editId ? 'Update your donation listing' : 'Share an item with your community'}
          </h1>
          <p className="mt-1.5 text-sm text-ink/75">
            Follow each quick step so verified NGOs and neighbours have accurate details for a smooth pickup.
          </p>
        </div>

        {/* Animated Progress Header */}
        <div className="mb-8 rounded-2xl border border-line bg-paper p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold text-darkgreen">
            <span>
              Step {step} of {WIZARD_STEPS.length}: {WIZARD_STEPS[step - 1].label}
            </span>
            <span className="text-amberink">{progressPct}% complete</span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-cream">
            <div
              className="h-full rounded-full bg-gradient-to-r from-freshgreen to-forest transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {WIZARD_STEPS.map((ws) => {
              const active = step === ws.id;
              const completed = step > ws.id;
              const disabled = Boolean(editId && ws.id === 1);
              return (
                <button
                  key={ws.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (ws.id < step || validateStep(step)) {
                      setStep(ws.id);
                    }
                  }}
                  className={`rounded-xl px-2 py-2 text-center text-[11px] font-semibold transition ${
                    active
                      ? 'bg-forest text-white shadow-sm'
                      : completed
                      ? 'bg-mint/70 text-darkgreen hover:bg-mint'
                      : 'bg-cream/80 text-ink/55 hover:text-ink'
                  } disabled:opacity-40`}
                >
                  <span className="hidden sm:inline">{ws.id}. </span>
                  {ws.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <form onSubmit={handleSubmit} className="card-surface space-y-6 p-6 sm:p-8">
            <ErrorBanner message={error} />

            {/* STEP 1: CATEGORY */}
            {step === 1 && !editId && (
              <div className="space-y-4 animate-fade-in-up">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-darkgreen">
                    1. Choose a donation category
                  </h2>
                  <p className="mt-1 text-xs text-ink/70">
                    Selecting the right category unlocks tailored safety and pickup fields.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {CATEGORIES.map((c) => {
                    const Icon = c.icon;
                    const selected = categorySlug === c.slug;
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => {
                          setCategorySlug(c.slug);
                          if (c.slug === 'food') setCondition('Sealed & Unopened');
                          else if (condition === 'Sealed & Unopened') setCondition('Good');
                        }}
                        className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-forest bg-mint/45 shadow-card'
                            : 'border-line bg-cream/55 hover:border-freshgreen hover:bg-paper'
                        }`}
                      >
                        <div
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                            selected ? 'bg-forest text-white' : 'bg-paper text-forest border border-line'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-serif text-base font-medium text-darkgreen">{c.name}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-ink/70">{c.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: ITEM DETAILS */}
            {step === 2 && (
              <div className="space-y-5 animate-fade-in-up">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-darkgreen">
                    2. Enter item details
                  </h2>
                  <p className="mt-1 text-xs text-ink/70">
                    Be clear and honest about quantity and condition so NGOs can plan transport.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-darkgreen">
                    <span>Item Name / Title *</span>
                    <Tooltip text="Include item type and key detail, e.g. 'Class 10 Science Textbooks' or 'Sealed Wheat Flour 5kg'." />
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Class 10 Science Textbooks or Sealed Rice Bags"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-darkgreen">Description *</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the item accurately, including anything a recipient or NGO should know before pickup..."
                    className="input-field"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-darkgreen">Condition *</label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="input-field"
                    >
                      <option value="Like new">Like new</option>
                      <option value="Good">Good</option>
                      <option value="Usable">Usable</option>
                      <option value="Sealed & Unopened">Sealed &amp; Unopened</option>
                      <option value="Fresh Produce">Fresh Produce</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-darkgreen">Quantity *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={quantityTotal}
                      onChange={(e) => setQuantityTotal(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-darkgreen">Unit *</label>
                    <input
                      required
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="packs, pieces, sets"
                      className="input-field"
                    />
                  </div>
                </div>

                {/* Category-specific fields */}
                {categorySlug === 'food' && (
                  <div className="space-y-4 rounded-2xl border border-orange/40 bg-amber-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-950">
                        Food &amp; Groceries Safety Fields
                      </p>
                      <button
                        type="button"
                        onClick={runFoodSafetyAI}
                        disabled={aiLoading}
                        className="text-xs font-semibold text-forest hover:text-amberink"
                      >
                        Run AI Food Screening →
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Expiry / Best-Before Date *</label>
                        <input
                          type="date"
                          required
                          value={expiryDate}
                          onChange={(e) => setExpiryDate(e.target.value)}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Packaging Status *</label>
                        <select
                          value={packagingStatus}
                          onChange={(e) => setPackagingStatus(e.target.value)}
                          className="input-field"
                        >
                          <option value="Factory sealed">Factory sealed</option>
                          <option value="Ventilated fresh produce crate">Ventilated fresh produce crate</option>
                          <option value="Unopened retail box">Unopened retail box</option>
                          <option value="Loose / home-packed">Loose / home-packed (triggers review)</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Storage Conditions *</label>
                      <input
                        required
                        value={storageConditions}
                        onChange={(e) => setStorageConditions(e.target.value)}
                        placeholder="e.g. Cool dry pantry, or refrigerated at 4°C"
                        className="input-field"
                      />
                    </div>
                    <label className="flex items-start gap-2.5 text-xs text-amber-950">
                      <input
                        type="checkbox"
                        checked={foodSafetyConfirmed}
                        onChange={(e) => setFoodSafetyConfirmed(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-forest"
                      />
                      <span>
                        I confirm this food is unspoiled, within its safe consumption window, and stored hygienically. I understand NEEDNEST AI checks do not certify food safety.
                      </span>
                    </label>
                  </div>
                )}

                {categorySlug === 'clothing' && (
                  <div className="grid gap-3 rounded-2xl border border-line bg-cream/65 p-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Clothing Type</label>
                      <input
                        value={metadata.clothingType || ''}
                        onChange={(e) => updateMeta('clothingType', e.target.value)}
                        placeholder="Jackets, blankets"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Size</label>
                      <input
                        value={metadata.size || ''}
                        onChange={(e) => updateMeta('size', e.target.value)}
                        placeholder="S / M / L / Free size"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Suitability</label>
                      <input
                        value={metadata.suitability || ''}
                        onChange={(e) => updateMeta('suitability', e.target.value)}
                        placeholder="Adults unisex, Kids"
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                {categorySlug === 'books' && (
                  <div className="grid gap-3 rounded-2xl border border-line bg-cream/65 p-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Book / Resource Name</label>
                      <input
                        value={metadata.bookName || ''}
                        onChange={(e) => updateMeta('bookName', e.target.value)}
                        placeholder="e.g. NCERT Science Set"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Class or Level</label>
                      <input
                        value={metadata.classOrLevel || ''}
                        onChange={(e) => updateMeta('classOrLevel', e.target.value)}
                        placeholder="Class 10 / Undergraduate"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Subject</label>
                      <input
                        value={metadata.subject || ''}
                        onChange={(e) => updateMeta('subject', e.target.value)}
                        placeholder="Mathematics, Storybooks"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Language</label>
                      <input
                        value={metadata.language || ''}
                        onChange={(e) => updateMeta('language', e.target.value)}
                        placeholder="English, Hindi"
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                {categorySlug === 'furniture' && (
                  <div className="grid gap-3 rounded-2xl border border-line bg-cream/65 p-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Dimensions</label>
                      <input
                        value={metadata.dimensions || ''}
                        onChange={(e) => updateMeta('dimensions', e.target.value)}
                        placeholder="120 x 60 x 75 cm"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Working Status</label>
                      <input
                        value={metadata.workingStatus || ''}
                        onChange={(e) => updateMeta('workingStatus', e.target.value)}
                        placeholder="Fully functional"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Pickup Requirements</label>
                      <input
                        value={metadata.pickupRequirements || ''}
                        onChange={(e) => updateMeta('pickupRequirements', e.target.value)}
                        placeholder="2 people / small van"
                        className="input-field"
                      />
                    </div>
                  </div>
                )}

                {categorySlug === 'essentials' && (
                  <div className="grid gap-3 rounded-2xl border border-line bg-cream/65 p-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Essential Type</label>
                      <input
                        value={metadata.essentialType || ''}
                        onChange={(e) => updateMeta('essentialType', e.target.value)}
                        placeholder="Hygiene kit, personal care"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Seal / Hygiene Status</label>
                      <input
                        value={metadata.sealStatus || ''}
                        onChange={(e) => updateMeta('sealStatus', e.target.value)}
                        placeholder="Unopened & factory sealed"
                        className="input-field"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: PHOTOGRAPHS */}
            {step === 3 && (
              <div className="space-y-5 animate-fade-in-up">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-darkgreen">
                    3. Upload photographs
                  </h2>
                  <p className="mt-1 text-xs text-ink/70">
                    Clear natural-light photos help recipients and NGOs confirm item condition quickly. If you skip photos, NEEDNEST uses a clean category visual.
                  </p>
                </div>

                {editId ? (
                  <div className="rounded-2xl border border-line bg-cream/70 p-4 text-xs text-ink/75">
                    Existing photos are preserved when editing listing details.
                  </div>
                ) : (
                  <>
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        addSelectedFiles(e.dataTransfer.files);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                        dragging
                          ? 'border-forest bg-mint/45'
                          : 'border-freshgreen/50 bg-cream/60 hover:border-forest hover:bg-mint/25'
                      }`}
                    >
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-forest shadow-sm">
                        <Upload className="h-5 w-5 text-amberink" />
                      </div>
                      <p className="text-sm font-semibold text-darkgreen">
                        Drag &amp; drop photos here, or click to browse
                      </p>
                      <p className="text-[11px] text-ink/60">
                        Up to 5 images · JPG, PNG, or WebP · Max 5 MB each
                      </p>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        multiple
                        onChange={(e) => addSelectedFiles(e.target.files)}
                        className="hidden"
                      />
                    </label>

                    {filePreviews.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {filePreviews.map((p, idx) => (
                          <div
                            key={`${p.file.name}-${idx}`}
                            className="group relative overflow-hidden rounded-2xl border border-line bg-cream"
                          >
                            {p.url ? (
                              <img
                                src={p.url}
                                alt={p.file.name}
                                className="h-28 w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-28 items-center justify-center text-ink/50">
                                <ImageIcon className="h-6 w-6" />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => removeFileAt(idx)}
                              aria-label={`Remove ${p.file.name}`}
                              className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-darkgreen/85 text-white transition hover:bg-red-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                            <p className="truncate px-2.5 py-1.5 text-[10px] text-ink/75">
                              {p.file.name}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* STEP 4: PICKUP LOCATION */}
            {step === 4 && (
              <div className="space-y-5 animate-fade-in-up">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-darkgreen">
                    4. Add pickup location
                  </h2>
                  <p className="mt-1 text-xs text-ink/70">
                    Your exact street address and phone are kept private until you approve a donation request.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-darkgreen">City *</label>
                    <input
                      required
                      value={locationCity}
                      onChange={(e) => setLocationCity(e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-darkgreen">
                      <span>Area / Locality *</span>
                      <Tooltip text="Provide a neighbourhood or landmark only (e.g. Indiranagar) to protect privacy." />
                    </label>
                    <input
                      required
                      value={locationArea}
                      onChange={(e) => setLocationArea(e.target.value)}
                      placeholder="e.g. Indiranagar"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-darkgreen">
                    Preferred Pickup Notes
                  </label>
                  <textarea
                    rows={3}
                    value={pickupNotes}
                    onChange={(e) => setPickupNotes(e.target.value)}
                    placeholder="Preferred pickup hours, metro gate landmark, or elevator/carrier note..."
                    className="input-field"
                  />
                </div>
              </div>
            )}

            {/* STEP 5: REVIEW & PUBLISH */}
            {step === 5 && (
              <div className="space-y-5 animate-fade-in-up">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-darkgreen">
                    5. Review &amp; publish
                  </h2>
                  <p className="mt-1 text-xs text-ink/70">
                    Double-check your item summary before making it visible to neighbours and verified NGOs.
                  </p>
                </div>

                <div className="rounded-2xl border border-line bg-cream/70 p-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CategoryLabel slug={categorySlug} />
                    <span className="font-semibold text-forest">{condition}</span>
                  </div>
                  <h3 className="font-serif text-xl font-medium text-darkgreen">{title || 'Untitled'}</h3>
                  <p className="leading-relaxed text-ink/80">{description}</p>
                  <div className="grid gap-2 border-t border-line pt-3 sm:grid-cols-2">
                    <p>
                      <strong>Quantity:</strong> {quantityTotal} {unit}
                    </p>
                    <p className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-amberink" />
                      <span>
                        {locationArea}, {locationCity}
                      </span>
                    </p>
                    {categorySlug === 'food' && (
                      <>
                        <p>
                          <strong>Best before:</strong> {expiryDate}
                        </p>
                        <p>
                          <strong>Storage:</strong> {storageConditions}
                        </p>
                      </>
                    )}
                    <p>
                      <strong>Photos attached:</strong> {files.length}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              {step > (editId ? 2 : 1) ? (
                <button type="button" onClick={goBack} className="btn-secondary py-2.5 text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < 5 ? (
                <button type="button" onClick={goNext} className="btn-primary py-2.5 text-xs">
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button type="submit" disabled={submitting} className="btn-accent py-3 text-xs">
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting
                    ? 'Saving listing...'
                    : editId
                    ? 'Save Changes'
                    : 'Publish Donation Listing'}
                </button>
              )}
            </div>
          </form>

          {/* AI Assistant Sidebar */}
          <aside className="space-y-4">
            <div className="card-surface bg-paper p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Sparkles className="h-4 w-4 text-amberink" />
                AI Donation Assistants
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink/70">
                Need help categorizing or polishing your description? Our AI agents suggest improvements that always require your confirmation.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={runClassificationAI}
                  disabled={aiLoading}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  <Wand2 className="h-3.5 w-3.5 text-amberink" />
                  Classify Item
                </button>
                <button
                  type="button"
                  onClick={runQualityAI}
                  disabled={aiLoading}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-forest" />
                  Check Quality
                </button>
              </div>
            </div>

            {aiClassify && (
              <div className="card-surface border-orange/45 bg-amber-50/40 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-darkgreen">Classification Agent</span>
                  <StatusBadge status={aiClassify.tier} />
                </div>
                <p className="mt-2">
                  Suggested category: <strong className="uppercase">{aiClassify.categorySlug}</strong> ({Math.round((aiClassify.confidence || 0.8) * 100)}% confidence)
                </p>
                <p className="mt-1 text-ink/70">{aiClassify.reasoningSummary}</p>
                {aiClassify.missingFields?.length > 0 && (
                  <p className="mt-2 text-amber-900">
                    Suggested fields to fill: {aiClassify.missingFields.join(', ')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={applyClassification}
                  className="btn-primary mt-3 w-full py-2 text-xs"
                >
                  Confirm &amp; Apply Category
                </button>
              </div>
            )}

            {aiQuality && (
              <div className="card-surface p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-darkgreen">Listing Quality Agent</span>
                  <StatusBadge status={aiQuality.tier} />
                </div>
                {aiQuality.duplicateWarning && (
                  <p className="mt-2 rounded-lg bg-red-50 p-2 font-medium text-red-800">
                    Warning: You already have an active listing with this exact title.
                  </p>
                )}
                {aiQuality.missingDetails?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-ink/75">
                    {aiQuality.missingDetails.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
                {aiQuality.suggestions?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-forest">
                    {aiQuality.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (aiQuality.improvedTitle) setTitle(aiQuality.improvedTitle);
                    if (aiQuality.improvedDescription) setDescription(aiQuality.improvedDescription);
                    showToast('Applied polished text (no facts added).', 'success');
                  }}
                  className="btn-secondary mt-3 w-full py-2 text-xs"
                >
                  Apply Clarity Polish
                </button>
              </div>
            )}

            {aiFoodCheck && (
              <div className="card-surface border-red-200 bg-red-50/40 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold text-darkgreen">
                    <ShieldAlert className="h-4 w-4 text-amberink" /> Food Safety Agent
                  </span>
                  <StatusBadge status={aiFoodCheck.tier} />
                </div>
                {aiFoodCheck.blocked && (
                  <p className="mt-2 font-semibold text-red-700">{aiFoodCheck.reason}</p>
                )}
                {aiFoodCheck.flags?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-amber-900">
                    {aiFoodCheck.flags.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                )}
                <ul className="mt-2 list-disc space-y-1 pl-4 text-ink/70">
                  {aiFoodCheck.reminders?.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
