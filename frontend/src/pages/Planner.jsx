
import { useEffect, useState } from "react";
import axios from "axios";
import { jsPDF } from "jspdf";
import Navbar from "../components/Navbar";

const interestsList = [
  "Food",
  "Sightseeing",
  "Culture",
  "Adventure",
  "Nature",
  "Shopping",
  "History",
  "Photography"
];

function Planner({
  onBack,
  onViewSavedTrips,
  onLogout,
  onViewProfile,
  onViewPackingChecklist,
  onViewSavedPackingLists,
  initialDestination
}) {
  const [form, setForm] = useState({
    destination: "",
    country: "India",
    days: 2,
    travelers: 1,
    budget: "Modest",
    max_budget: "",
    interests: ["Food", "Sightseeing", "Culture"],
    notes: "",
    travel_pace: "Balanced",
    travel_style: "Leisure & relaxation"
  });

  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const [refinementInstructions, setRefinementInstructions] = useState("");
  const [refining, setRefining] = useState(false);
  const [refinementMessage, setRefinementMessage] = useState("");

  useEffect(() => {
    if (initialDestination) {
      setForm((previous) => ({
        ...previous,
        destination: initialDestination.destination || "",
        country: initialDestination.country || "India",
        days: Math.min(
          14,
          Math.max(
            1,
            Number(initialDestination.suggested_duration) ||
              previous.days
          )
        )
      }));

      setItinerary(null);
      setError("");
      setSaveMessage("");
      setRefinementMessage("");
    }
  }, [initialDestination]);

  const updateField = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  const toggleInterest = (interest) => {
    setForm((previous) => ({
      ...previous,
      interests: previous.interests.includes(interest)
        ? previous.interests.filter((item) => item !== interest)
        : [...previous.interests, interest]
    }));
  };

  const generateItinerary = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setItinerary(null);
    setSaveMessage("");
    setRefinementMessage("");

    if (form.max_budget && Number(form.max_budget) <= 0) {
      setError("Please enter a valid maximum budget.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/itinerary/generate`,
        {
          ...form,
          days: Number(form.days),
          travelers: Number(form.travelers),
          max_budget: form.max_budget
            ? Number(form.max_budget)
            : null
        }
      );

      setItinerary(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to generate your itinerary. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const refineMyItinerary = async (e) => {
    e.preventDefault();

    if (!itinerary) return;

    if (!refinementInstructions.trim()) {
      setRefinementMessage("Please describe what you want to change.");
      return;
    }

    setRefining(true);
    setRefinementMessage("");
    setError("");

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/itinerary/refine`,
        {
          itinerary,
          destination: form.destination,
          country: form.country,
          days: Number(form.days),
          travelers: Number(form.travelers),
          budget: form.budget,
          travel_pace: form.travel_pace,
          travel_style: form.travel_style,
          interests: form.interests,
          notes: form.notes,
          refinement_instructions: refinementInstructions.trim()
        }
      );

      setItinerary(response.data);
      setRefinementInstructions("");
      setRefinementMessage(
        "Your itinerary has been updated successfully! ✨"
      );
      setSaveMessage("");
    } catch (err) {
      setRefinementMessage(
        err.response?.data?.detail ||
        "Unable to refine your itinerary. Please try again."
      );
    } finally {
      setRefining(false);
    }
  };
  



  
const saveTrip = async () => {
  const token = localStorage.getItem("roamly_token");

  if (!token) {
    setSaveMessage("Please log in again to save your trip.");
    return;
  }

  setSaving(true);
  setSaveMessage("");

  try {
    const response = await axios.post(
      `${import.meta.env.VITE_API_URL}/api/saved-trips/save`,
      {
        destination: itinerary.destination,
        trip_details: {
          ...itinerary,
          country: form.country,
          days: Number(form.days),
          travelers: Number(form.travelers),
          budget: form.budget,
          max_budget: form.max_budget
            ? Number(form.max_budget)
            : null,
          interests: form.interests,
          notes: form.notes,
          travel_pace: form.travel_pace,
          travel_style: form.travel_style
        }
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    setSaveMessage(
      response.data.message || "Your journey has been saved successfully!"
    );
  } catch (err) {
    console.error("Save trip error:", err.response?.data || err);

    setSaveMessage(
      err.response?.data?.detail ||
      "Unable to save your trip. Please try again."
    );
  } finally {
    setSaving(false);
  }
};


  const downloadPDF = () => {
    if (!itinerary) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;

    const purple = [112, 88, 181];
    const dark = [48, 40, 65];
    const muted = [125, 115, 140];
    const lavender = [242, 238, 255];
    const lightBackground = [250, 248, 255];
    const white = [255, 255, 255];

    const breakdown = itinerary.budget_breakdown || {};
    const currency = breakdown.currency_code || "INR";

    const formatAmount = (amount) => {
      const number = Number(amount || 0);
      return `${currency} ${number.toLocaleString("en-IN")}`;
    };

    const pdfSafeText = (value) => {
      return String(value || "")
        .replace(/₹/g, "INR ")
        .replace(/€/g, "EUR ")
        .replace(/£/g, "GBP ")
        .replace(/\$/g, "USD ");
    };

    let y = 25;

    const addPageHeader = () => {
      doc.setFillColor(...lavender);
      doc.rect(0, 0, pageWidth, 14, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...purple);

      doc.text(
        "ROAMLY | YOUR PERSONAL TRAVEL COMPANION",
        margin,
        9
      );

      y = 25;
    };

    const checkPageSpace = (requiredHeight = 15) => {
      if (y + requiredHeight > pageHeight - 23) {
        doc.addPage();
        addPageHeader();
      }
    };

    const addText = (
      text,
      size = 11,
      bold = false,
      color = dark,
      lineHeight = 7
    ) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(...color);

      const lines = doc.splitTextToSize(
        pdfSafeText(text),
        contentWidth
      );

      checkPageSpace(lines.length * lineHeight + 5);

      doc.text(lines, margin, y);
      y += lines.length * lineHeight + 4;
    };

    const addSection = (heading) => {
      y += 4;
      checkPageSpace(18);

      doc.setFillColor(...lavender);
      doc.roundedRect(
        margin,
        y - 6,
        contentWidth,
        12,
        2,
        2,
        "F"
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...purple);
      doc.text(heading, margin + 4, y + 2);

      y += 14;
    };

    const addSubheading = (heading) => {
      checkPageSpace(13);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...dark);
      doc.text(heading, margin, y);

      y += 8;
    };

    // COVER PAGE
    doc.setFillColor(242, 238, 255);
    doc.rect(0, 0, pageWidth, pageHeight, "F");

    doc.setFillColor(220, 210, 245);
    doc.circle(pageWidth - 15, 35, 35, "F");

    doc.setFillColor(232, 224, 249);
    doc.circle(15, pageHeight - 30, 24, "F");

    doc.setTextColor(...purple);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("ROAMLY", 20, 35);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      "YOUR PERSONAL TRAVEL COMPANION",
      20,
      43
    );

    doc.setDrawColor(...purple);
    doc.setLineWidth(0.5);
    doc.line(20, 58, pageWidth - 20, 58);

    doc.setTextColor(...muted);
    doc.setFontSize(11);
    doc.text(
      "YOUR NEXT ADVENTURE BEGINS HERE",
      20,
      85
    );

    doc.setTextColor(...dark);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(30);

    const destinationLines = doc.splitTextToSize(
      pdfSafeText(itinerary.destination || "Your Destination"),
      pageWidth - 40
    );

    doc.text(destinationLines, 20, 105);

    let coverY = 105 + destinationLines.length * 13;

    if (form.country) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(17);
      doc.setTextColor(...purple);
      doc.text(pdfSafeText(form.country), 20, coverY + 3);
      coverY += 18;
    }

    const cardY = coverY + 10;

    doc.setFillColor(...white);
    doc.roundedRect(
      20,
      cardY,
      pageWidth - 40,
      82,
      5,
      5,
      "F"
    );

    doc.setTextColor(...purple);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("YOUR TRIP AT A GLANCE", 30, cardY + 15);

    doc.setTextColor(...dark);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(`Duration: ${form.days} days`, 30, cardY + 29);
    doc.text(`Travellers: ${form.travelers}`, 30, cardY + 40);
    doc.text(`Budget preference: ${form.budget}`, 30, cardY + 51);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...purple);

    const coverBudget = doc.splitTextToSize(
      `Estimated Budget: ${pdfSafeText(
        itinerary.total_estimated_budget || "Not specified"
      )}`,
      pageWidth - 65
    );

    doc.text(coverBudget, 30, cardY + 64);

    doc.setTextColor(...muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const savedDate = new Date().toLocaleDateString();

    doc.text(
      `Prepared with Roamly | ${savedDate}`,
      20,
      pageHeight - 25
    );

    doc.setFont("helvetica", "italic");
    doc.text(
      "Explore more. Plan smarter. Travel better.",
      20,
      pageHeight - 17
    );

    // CONTENT PAGE
    doc.addPage();
    addPageHeader();

    addSection("TRIP OVERVIEW");

    addText(
      itinerary.overview ||
      "Your personalized travel adventure.",
      11
    );

    addText(`Destination: ${itinerary.destination}`, 10);
    addText(`Country: ${form.country}`, 10);
    addText(`Duration: ${form.days} days`, 10);
    addText(`Number of travellers: ${form.travelers}`, 10);
    addText(`Budget preference: ${form.budget}`, 10);
    addText(`Travel pace: ${form.travel_pace}`, 10);
    addText(`Travel style: ${form.travel_style}`, 10);

    if (form.max_budget) {
      addText(
        `Your maximum spending limit: ${formatAmount(form.max_budget)}`,
        10,
        true,
        purple
      );
    }

    // SMART BUDGET BREAKDOWN
    if (itinerary.budget_breakdown) {
      addSection("SMART BUDGET BREAKDOWN");

      addText(
        breakdown.estimate_note ||
        "Approximate estimated costs for your trip.",
        9,
        false,
        muted
      );

      const budgetItems = [
        ["Accommodation", breakdown.accommodation],
        ["Food", breakdown.food],
        ["Transportation", breakdown.transportation],
        ["Activities", breakdown.activities],
        ["Miscellaneous", breakdown.miscellaneous]
      ];

      budgetItems.forEach(([label, amount]) => {
        checkPageSpace(15);

        doc.setFillColor(...lightBackground);
        doc.roundedRect(
          margin,
          y - 5,
          contentWidth,
          12,
          2,
          2,
          "F"
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...dark);
        doc.text(label, margin + 4, y + 2);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(...purple);
        doc.text(
          formatAmount(amount),
          pageWidth - margin - 4,
          y + 2,
          { align: "right" }
        );

        y += 16;
      });

      checkPageSpace(23);

      doc.setFillColor(...lavender);
      doc.roundedRect(
        margin,
        y - 5,
        contentWidth,
        17,
        2,
        2,
        "F"
      );

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...purple);
      doc.text("TOTAL ESTIMATED COST", margin + 4, y + 5);

      doc.setTextColor(...dark);
      doc.text(
        formatAmount(breakdown.total),
        pageWidth - margin - 4,
        y + 5,
        { align: "right" }
      );

      y += 19;

      if (form.max_budget) {
        const limit = Number(form.max_budget);
        const total = Number(breakdown.total || 0);
        const difference = limit - total;
        const overBudget = difference < 0;

        checkPageSpace(31);

        doc.setFillColor(...lightBackground);
        doc.roundedRect(
          margin,
          y,
          contentWidth,
          25,
          3,
          3,
          "F"
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(...purple);
        doc.text("YOUR SPENDING LIMIT", margin + 4, y + 8);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(...dark);
        doc.text(
          `Limit: ${formatAmount(limit)}`,
          margin + 4,
          y + 17
        );

        const status = overBudget
          ? `Over budget by ${formatAmount(Math.abs(difference))}`
          : `${formatAmount(difference)} remaining`;

        doc.setFont("helvetica", "bold");
        doc.setTextColor(
          ...(overBudget ? [180, 75, 90] : purple)
        );

        doc.text(
          status,
          pageWidth - margin - 4,
          y + 17,
          { align: "right" }
        );

        y += 32;
      }
    }

    // COST SAVING SUGGESTIONS
    if (itinerary.cost_saving_suggestions?.length) {
      addSection("COST-SAVING SUGGESTIONS");

      itinerary.cost_saving_suggestions.forEach((suggestion) => {
        addText(`- ${suggestion}`, 10, false, dark, 6);
      });
    }

    // DAILY ITINERARY
    addSection("YOUR DAILY ITINERARY");

    const days = itinerary.itinerary || [];

    days.forEach((day) => {
      y += 3;

      addText(
        `DAY ${day.day}: ${day.title || "Your Daily Adventure"}`,
        13,
        true,
        purple
      );

      addSubheading("Things to do");

      const activities = day.activities || [];

      if (activities.length === 0) {
        addText("No activities specified.", 10, false, muted);
      } else {
        activities.forEach((activity) => {
          addText(`- ${activity}`, 10, false, dark, 6);
        });
      }

      addSubheading("Food suggestions");

      const foods = day.food_suggestions || [];

      if (foods.length === 0) {
        addText("No food suggestions specified.", 10, false, muted);
      } else {
        foods.forEach((food) => {
          addText(`- ${food}`, 10, false, dark, 6);
        });
      }

      addText(
        `Estimated daily cost: ${pdfSafeText(
          day.estimated_cost || "Not specified"
        )}`,
        10,
        true,
        purple
      );

      y += 5;
    });

    // TRAVEL TIPS
    addSection("TRAVEL TIPS");

    const tips = itinerary.travel_tips || [];

    if (tips.length === 0) {
      addText(
        "No additional travel tips provided.",
        10,
        false,
        muted
      );
    } else {
      tips.forEach((tip) => {
        addText(`- ${tip}`, 10, false, dark, 6);
      });
    }

    // FOOTERS AND PAGE NUMBERS
    const pageCount = doc.internal.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);

      doc.setDrawColor(225, 218, 238);
      doc.line(
        margin,
        pageHeight - 15,
        pageWidth - margin,
        pageHeight - 15
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...muted);

      doc.text("ROAMLY", margin, pageHeight - 9);

      doc.text(
        `Page ${i} of ${pageCount}`,
        pageWidth - margin,
        pageHeight - 9,
        { align: "right" }
      );
    }

    const filename = `${(itinerary.destination || "Travel")
      .replace(/[^a-z0-9]/gi, "_")}_Roamly_Itinerary.pdf`;

    doc.save(filename);
  };

  const breakdown = itinerary?.budget_breakdown;

  const formatBudget = (amount) => {
    if (!breakdown) return "";

    const symbol = breakdown.currency_symbol || "";
    return `${symbol}${Number(amount || 0).toLocaleString("en-IN")}`;
  };

  const budgetTotal = Number(breakdown?.total || 0);
  const personalLimit = Number(form.max_budget || 0);
  const isOverBudget =
    personalLimit > 0 && budgetTotal > personalLimit;

  return (
    <div className="planner-page">
      <Navbar
        onHome={onBack}
        onLogout={onLogout}
        isLoggedIn={true}
        onProfile={onViewProfile}
        onPlan={() =>
          document.querySelector(".planner-form-section")?.scrollIntoView({
            behavior: "smooth"
          })
        }
      />

      <main className="planner-container">
        <div className="planner-top-actions">
          <button className="planner-back-btn" onClick={onBack}>
            ← Back to Home
          </button>

          <div className="planner-extra-actions">
            <button
              className="planner-saved-btn"
              onClick={onViewSavedTrips}
            >
              ♡ My Saved Trips
            </button>

            <button
              className="planner-packing-btn"
              onClick={onViewPackingChecklist}
            >
              🧳 Packing Checklist
            </button>

            <button
              className="planner-saved-btn"
              onClick={onViewSavedPackingLists}
            >
              ♡ My Packing Lists
            </button>
          </div>
        </div>

        <section className="planner-hero">
          <div className="planner-hero-content">
            <span className="eyebrow">
              ✦ YOUR PERSONAL TRAVEL PLANNER
            </span>

            <h1>
              Let's plan your
              <span> next getaway.</span>
            </h1>

            <p>
              Every great journey begins with a little inspiration.
              Tell us what you love, and let Roamly create a trip
              that feels uniquely yours.
            </p>

            <div className="planner-trust">
              <span>✧ AI-powered planning</span>
              <span>♡ Made around you</span>
            </div>
          </div>

          <div className="planner-hero-art">
            <img
              src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900"
              alt="Beautiful scenic travel destination"
            />

            <div className="planner-image-caption">
              <span>✦</span>
              Your next story starts here
            </div>
          </div>
        </section>

        <section className="planner-form-section">
          <div className="planner-section-heading">
            <span className="eyebrow">YOUR JOURNEY, YOUR WAY</span>
            <h2>Tell us about your getaway</h2>
            <p>
              A few details will help us create your perfect itinerary.
            </p>
          </div>

          <form
            className="planner-card"
            onSubmit={generateItinerary}
          >
            <div className="planner-form-heading">
              <span className="planner-form-icon">✈</span>

              <div>
                <h3>Trip essentials</h3>
                <p>Where would you like to go?</p>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Destination</label>
                <input
                  name="destination"
                  placeholder="e.g. Jaipur, Bali, Paris"
                  value={form.destination}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="form-group">
                <label>Country</label>
                <input
                  name="country"
                  placeholder="e.g. India"
                  value={form.country}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="form-group">
                <label>Duration (days)</label>
                <input
                  type="number"
                  name="days"
                  min="1"
                  max="14"
                  value={form.days}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="form-group">
                <label>Number of travellers</label>
                <input
                  type="number"
                  name="travelers"
                  min="1"
                  value={form.travelers}
                  onChange={updateField}
                  required
                />
              </div>

              <div className="form-group planner-budget-group">
                <label>Choose your budget</label>
                <select
                  name="budget"
                  value={form.budget}
                  onChange={updateField}
                >
                  <option value="Budget">Budget</option>
                  <option value="Modest">Modest</option>
                  <option value="Comfortable">Comfortable</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>

              <div className="form-group">
                <label>Maximum budget (optional)</label>
                <input
                  type="number"
                  name="max_budget"
                  min="1"
                  placeholder="Enter your spending limit"
                  value={form.max_budget}
                  onChange={updateField}
                />

                <p className="planner-helper">
                  Enter the amount in your destination's local currency.
                  For example, INR for India or EUR for France.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="travel_pace">Travel Pace</label>
                <select
                  id="travel_pace"
                  name="travel_pace"
                  value={form.travel_pace}
                  onChange={updateField}
                >
                  <option value="Relaxed">Relaxed</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Packed">Packed</option>
                </select>
                <small>
                  Choose how busy or relaxed your days should be.
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="travel_style">Travel Style</label>
                <select
                  id="travel_style"
                  name="travel_style"
                  value={form.travel_style}
                  onChange={updateField}
                >
                  <option value="Leisure & relaxation">
                    Leisure & relaxation
                  </option>
                  <option value="Adventure & exploration">
                    Adventure & exploration
                  </option>
                  <option value="Cultural immersion">
                    Cultural immersion
                  </option>
                  <option value="Luxury & comfort">
                    Luxury & comfort
                  </option>
                  <option value="Budget exploration">
                    Budget exploration
                  </option>
                </select>
                <small>
                  Personalize your trip around your preferred experience.
                </small>
              </div>
            </div>

            <div className="planner-form-divider" />

            <div className="form-group planner-interests-group">
              <label>What would you love to experience?</label>

              <p className="planner-helper">
                Select as many interests as you like.
              </p>

              <div className="interest-options">
                {interestsList.map((interest) => (
                  <button
                    type="button"
                    key={interest}
                    className={`interest-chip ${
                      form.interests.includes(interest) ? "selected" : ""
                    }`}
                    aria-pressed={form.interests.includes(interest)}
                    onClick={() => toggleInterest(interest)}
                  >
                    {form.interests.includes(interest) ? "✓ " : "+ "}
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group planner-notes-group">
              <label>Anything else we should know?</label>

              <p className="planner-helper">
                Share your preferences or special requirements.
              </p>

              <textarea
                name="notes"
                placeholder="For example: I prefer peaceful places, scenic views and local food..."
                value={form.notes}
                onChange={updateField}
              />
            </div>

            <button
              className="primary-btn generate-btn"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "✧ Creating your getaway..."
                : "✨ Generate My Itinerary"}
            </button>

            <p className="planner-form-footnote">
              Made with care by Roamly. Your next adventure awaits.
            </p>
          </form>
        </section>

        {error && (
          <div className="error-message">
            {String(error)}
          </div>
        )}

        {loading && (
          <div className="planner-loading">
            <div className="planner-loading-icon">✈</div>

            <h3>Dreaming up your next adventure...</h3>

            <p>
              Our AI travel planner is putting together a journey
              around your interests.
            </p>
          </div>
        )}

        {itinerary && (
          <section
            className="result-section"
            id="generated-itinerary"
          >
            <div className="result-hero">
              <span className="eyebrow">
                ✦ YOUR PERSONALIZED GETAWAY
              </span>

              <h2>{itinerary.destination}</h2>

              <p>{itinerary.overview}</p>

              <div className="result-highlights">
                <span>✈ {form.days} days</span>
                <span>♡ {form.travelers} traveller(s)</span>
                <span>✧ {form.budget} budget</span>
                <span>◷ {form.travel_pace} pace</span>
                <span>♡ {form.travel_style}</span>
              </div>
            </div>

            <div className="budget-box">
              <span>ESTIMATED TOTAL BUDGET</span>
              <h3>{itinerary.total_estimated_budget}</h3>

              {breakdown && (
                <p>{breakdown.estimate_note}</p>
              )}
            </div>

            {breakdown && (
              <div className="result-card budget-breakdown">
                <span className="eyebrow">
                  YOUR TRIP FINANCES
                </span>

                <h2>Smart budget breakdown</h2>

                <p>
                  Approximate costs for {form.travelers} traveller(s)
                  across {form.days} day(s).
                </p>

                <div className="budget-breakdown-list">
                  <div className="budget-breakdown-item">
                    <span>🏨 Accommodation</span>
                    <strong>{formatBudget(breakdown.accommodation)}</strong>
                  </div>

                  <div className="budget-breakdown-item">
                    <span>🍽 Food</span>
                    <strong>{formatBudget(breakdown.food)}</strong>
                  </div>

                  <div className="budget-breakdown-item">
                    <span>🚕 Transportation</span>
                    <strong>{formatBudget(breakdown.transportation)}</strong>
                  </div>

                  <div className="budget-breakdown-item">
                    <span>🎟 Activities</span>
                    <strong>{formatBudget(breakdown.activities)}</strong>
                  </div>

                  <div className="budget-breakdown-item">
                    <span>🛍 Miscellaneous</span>
                    <strong>{formatBudget(breakdown.miscellaneous)}</strong>
                  </div>

                  <div className="budget-breakdown-total">
                    <span>Estimated total</span>
                    <strong>{formatBudget(breakdown.total)}</strong>
                  </div>
                </div>

                {form.max_budget && (
                  <div className="personal-budget-status">
                    <h3>Your spending limit</h3>

                    <p>
                      Your limit: {formatBudget(personalLimit)}
                    </p>

                    {isOverBudget ? (
                      <p>
                        Your estimated trip cost is{" "}
                        {formatBudget(budgetTotal - personalLimit)}{" "}
                        above your limit. Consider the cost-saving
                        suggestions below.
                      </p>
                    ) : (
                      <p>
                        Your estimated trip cost is within your
                        spending limit, with{" "}
                        {formatBudget(personalLimit - budgetTotal)}{" "}
                        remaining.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {itinerary.cost_saving_suggestions?.length > 0 && (
              <div className="result-card cost-saving-card">
                <span className="eyebrow">TRAVEL SMARTER</span>

                <h2>Ways to save on this trip</h2>

                <ul>
                  {itinerary.cost_saving_suggestions.map(
                    (suggestion, index) => (
                      <li key={index}>{suggestion}</li>
                    )
                  )}
                </ul>
              </div>
            )}

            <div className="itinerary-heading">
              <span className="eyebrow">YOUR TRAVEL PLAN</span>
              <h2>A little adventure, every day.</h2>
              <p>Here's what your journey could look like.</p>
            </div>

            {(itinerary.itinerary || []).map((day) => (
              <article className="day-card" key={day.day}>
                <div className="day-card-heading">
                  <span className="day-number">
                    DAY {day.day}
                  </span>

                  <h3>{day.title}</h3>
                </div>

                <div className="day-card-content">
                  <div>
                    <h4>☀ Things to do</h4>

                    <ul>
                      {(day.activities || []).map((activity, index) => (
                        <li key={index}>{activity}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4>♡ Food suggestions</h4>

                    <ul>
                      {(day.food_suggestions || []).map((food, index) => (
                        <li key={index}>{food}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="day-cost">
                  <strong>Estimated daily cost</strong>
                  <span>{day.estimated_cost}</span>
                </div>
              </article>
            ))}

            {/* ITERATIVE ITINERARY REFINEMENT */}
            <div className="result-card refinement-card">
              <span className="eyebrow">
                ✦ MAKE IT YOURS
              </span>

              <h2>Want to change something?</h2>

              <p>
                Tell Roamly what you would like to adjust.
                You can add activities, remove places, change your
                schedule or make your trip more relaxed.
              </p>

              <form onSubmit={refineMyItinerary}>
                <div className="form-group">
                  <label htmlFor="refinementInstructions">
                    How should we improve your itinerary?
                  </label>

                  <textarea
                    id="refinementInstructions"
                    value={refinementInstructions}
                    onChange={(e) =>
                      setRefinementInstructions(e.target.value)
                    }
                    placeholder="For example: Make Day 2 more relaxed, add local markets, remove crowded attractions, or include more nature activities..."
                    rows="4"
                    maxLength="1000"
                    disabled={refining}
                  />

                  <p className="planner-helper">
                    Describe your changes in your own words.
                  </p>
                </div>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={refining || !refinementInstructions.trim()}
                >
                  {refining
                    ? "✧ Improving your itinerary..."
                    : "✨ Refine My Itinerary"}
                </button>
              </form>

              {refinementMessage && (
                <p className="save-message" role="status">
                  {String(refinementMessage)}
                </p>
              )}
            </div>

            <div className="result-card planner-tips">
              <span className="eyebrow">
                A FEW THINGS TO REMEMBER
              </span>

              <h2>Travel tips for your journey</h2>

              <ul>
                {(itinerary.travel_tips || []).map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>

            <div className="save-trip-panel">
              <div>
                <span className="eyebrow">
                  KEEP YOUR MEMORIES CLOSE
                </span>

                <h2>Love this itinerary?</h2>

                <p>
                  Save your journey and revisit your travel plans
                  whenever you like.
                </p>
              </div>

              <button
                className="primary-btn"
                onClick={saveTrip}
                disabled={saving}
              >
                {saving ? "Saving your trip..." : "♡ Save My Trip"}
              </button>

              <button
                className="primary-btn"
                onClick={downloadPDF}
              >
                ↓ Download Itinerary PDF
              </button>

              {saveMessage && (
                <p className="save-message">
                  {String(saveMessage)}
                </p>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <strong>Roamly ✦</strong>
        <p>
          Explore more. Plan smarter. Travel better. Made with 💜
        </p>
      </footer>
    </div>
  );
}

export default Planner;
