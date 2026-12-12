
import { useEffect, useState } from "react";
import axios from "axios";
import { jsPDF } from "jspdf";

function SavedTrips({ onBack, onViewTrip }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedTrip, setExpandedTrip] = useState(null);
  const [deletingTrip, setDeletingTrip] = useState(null);
  const [destinationImages, setDestinationImages] = useState({});
  const [sharingTrip, setSharingTrip] = useState(null);
  const [shareStatus, setShareStatus] = useState({});

  const [editingTrip, setEditingTrip] = useState(null);
  const [editForm, setEditForm] = useState({
    destination: "",
    country: "",
    days: 2,
    travelers: 1,
    budget: "Modest",
    max_budget: "",
    interests: [],
    notes: ""
  });
  const [regeneratingTrip, setRegeneratingTrip] = useState(false);
  const [editError, setEditError] = useState("");

  // Fetch saved trips
  useEffect(() => {
    const fetchTrips = async () => {
      const token = localStorage.getItem("roamly_token");

      if (!token) {
        setError("Please log in to view your saved trips.");
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/saved-trips/`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        console.log("SAVED TRIP DATA:", response.data.trips);
        setTrips(response.data.trips || []);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load your saved trips."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTrips();
  }, []);

  // Fetch destination images from Wikimedia Commons
  useEffect(() => {
    if (trips.length === 0) return;

    let cancelled = false;

    const fetchDestinationImages = async () => {
      const results = await Promise.all(
        trips.map(async (trip) => {
          try {
            const params = new URLSearchParams({
              action: "query",
              format: "json",
              origin: "*",
              generator: "search",
              gsrsearch: `${trip.destination} ${trip.trip_details?.country || ""}`,
              gsrnamespace: "6",
              gsrlimit: "10",
              prop: "imageinfo",
              iiprop: "url",
              iiurlwidth: "900"
            });

            const response = await fetch(
              `https://commons.wikimedia.org/w/api.php?${params}`
            );

            if (!response.ok) return null;

            const data = await response.json();

            const pages = Object.values(
              data.query?.pages || {}
            ).sort((a, b) => a.index - b.index);

            const image = pages.find(
              (page) => page.imageinfo?.[0]?.thumburl
            );

            return image
              ? {
                  id: trip.id,
                  url: image.imageinfo[0].thumburl
                }
              : null;
          } catch (err) {
            console.error(
              `Image search failed for ${trip.destination}:`,
              err
            );
            return null;
          }
        })
      );

      if (!cancelled) {
        setDestinationImages((previous) => {
          const updated = { ...previous };

          results.forEach((result) => {
            if (result) {
              updated[result.id] = result.url;
            }
          });

          return updated;
        });
      }
    };

    fetchDestinationImages();

    return () => {
      cancelled = true;
    };
  }, [trips]);

  // Fallback destination images
  const getDestinationImage = (destination) => {
    const place = (destination || "").toLowerCase();

    if (place.includes("jaipur") || place.includes("rajasthan")) {
      return "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=900";
    }

    if (place.includes("bali")) {
      return "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900";
    }

    if (place.includes("santorini")) {
      return "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=900";
    }

    if (place.includes("paris")) {
      return "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=900";
    }

    if (place.includes("london")) {
      return "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=900";
    }

    if (place.includes("goa")) {
      return "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900";
    }

    return "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=900";
  };

  const toggleItinerary = (tripId) => {
    setExpandedTrip((previous) =>
      previous === tripId ? null : tripId
    );
  };

  // Start editing a saved trip
  const startEditing = (trip) => {
    const details = trip.trip_details || {};
    const parts = (trip.destination || "").split(",");
    const parsedCountry =
      parts.length > 1 ? parts.slice(1).join(",").trim() : "";

    setEditingTrip(trip.id);

    setEditForm({
      destination:
        parts.length > 1 ? parts[0].trim() : trip.destination || "",
      country: details.country || parsedCountry || "",
      days: details.days || details.itinerary?.length || 2,
      travelers: details.travelers || 1,
      budget: details.budget || "Modest",
      max_budget: details.max_budget ?? "",
      interests: Array.isArray(details.interests)
        ? details.interests
        : [],
      notes: details.notes || ""
    });

    setEditError("");
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingTrip(null);
    setEditError("");
  };

  // Handle form inputs
  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Handle interests
  const handleInterestsChange = (event) => {
    setEditForm((previous) => ({
      ...previous,
      interests: event.target.value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    }));
  };

  // Regenerate itinerary and update existing trip
  const regenerateItinerary = async (trip) => {
    const token = localStorage.getItem("roamly_token");

    if (!token) {
      setEditError("Please log in again to update your trip.");
      return;
    }

    if (!editForm.destination.trim() || !editForm.country.trim()) {
      setEditError("Please enter both destination and country.");
      return;
    }

    const days = Number(editForm.days);
    const travelers = Number(editForm.travelers);
    const maxBudget = editForm.max_budget
      ? Number(editForm.max_budget)
      : null;

    if (!Number.isInteger(days) || days < 1 || days > 14) {
      setEditError("Duration must be between 1 and 14 days.");
      return;
    }

    if (!Number.isInteger(travelers) || travelers < 1) {
      setEditError("Please enter at least one traveller.");
      return;
    }

    if (
      maxBudget !== null &&
      (!Number.isFinite(maxBudget) || maxBudget <= 0)
    ) {
      setEditError("Please enter a valid maximum budget.");
      return;
    }

    setRegeneratingTrip(true);
    setEditError("");

    try {
      const requestData = {
        destination: editForm.destination.trim(),
        country: editForm.country.trim(),
        days,
        travelers,
        budget: editForm.budget,
        max_budget: maxBudget,
        interests: editForm.interests,
        notes: editForm.notes
      };

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/itinerary/generate`,
        requestData
      );

      const generated = response.data;

      const updatedDetails = {
        ...generated,
        ...requestData
      };

      const updateResponse = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/saved-trips/${trip.id}`,
        {
          destination:
            generated.destination || requestData.destination,
          trip_details: updatedDetails
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const updatedTrip = updateResponse.data.trip || {
        ...trip,
        destination:
          generated.destination || requestData.destination,
        trip_details: updatedDetails
      };

      setTrips((previous) =>
        previous.map((item) =>
          item.id === trip.id ? updatedTrip : item
        )
      );

      setEditingTrip(null);
      setExpandedTrip(trip.id);

      setDestinationImages((previous) => {
        const updated = { ...previous };
        delete updated[trip.id];
        return updated;
      });
    } catch (err) {
      const message =
        err.response?.data?.detail ||
        "Unable to regenerate and update this trip. Please try again.";

      setEditError(
        typeof message === "string"
          ? message
          : JSON.stringify(message)
      );
    } finally {
      setRegeneratingTrip(false);
    }
  };

  // Download individual saved trip as PDF
  const downloadPDF = (trip) => {
    const details = trip.trip_details || {};
    const days = details.itinerary || [];
    const breakdown = details.budget_breakdown || {};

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

    const country =
      details.country ||
      trip.destination?.split(",").slice(1).join(",").trim() ||
      "";

    const destinationParts = (trip.destination || "").split(",");
    const lastPart = destinationParts[destinationParts.length - 1]?.trim();

    const destinationTitle =
      country && lastPart?.toLowerCase() === country.toLowerCase()
        ? destinationParts.slice(0, -1).join(",").trim()
        : trip.destination || "Your Destination";

    const duration = Number(details.days) || days.length || 2;
    const travelers = Number(details.travelers) || 1;
    const budgetPreference = details.budget || "Modest";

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
    doc.text("YOUR PERSONAL TRAVEL COMPANION", 20, 43);

    doc.setDrawColor(...purple);
    doc.setLineWidth(0.5);
    doc.line(20, 58, pageWidth - 20, 58);

    doc.setTextColor(...muted);
    doc.setFontSize(11);
    doc.text("YOUR NEXT ADVENTURE BEGINS HERE", 20, 85);

    doc.setTextColor(...dark);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(30);

    const destinationLines = doc.splitTextToSize(
      pdfSafeText(destinationTitle),
      pageWidth - 40
    );

    doc.text(destinationLines, 20, 105);

    let coverY = 105 + destinationLines.length * 13;

    if (country) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(17);
      doc.setTextColor(...purple);
      doc.text(pdfSafeText(country), 20, coverY + 3);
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

    doc.text(`Duration: ${duration} days`, 30, cardY + 29);
    doc.text(`Travellers: ${travelers}`, 30, cardY + 40);
    doc.text(`Budget preference: ${budgetPreference}`, 30, cardY + 51);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...purple);

    const coverBudget = doc.splitTextToSize(
      `Estimated Budget: ${pdfSafeText(
        details.total_estimated_budget || "Not specified"
      )}`,
      pageWidth - 65
    );

    doc.text(coverBudget, 30, cardY + 64);

    doc.setTextColor(...muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const savedDate = trip.created_at
      ? new Date(trip.created_at).toLocaleDateString()
      : new Date().toLocaleDateString();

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
      details.overview || "Your personalized travel adventure.",
      11
    );

    addText(`Destination: ${destinationTitle}`, 10);
    addText(`Country: ${country || "Not specified"}`, 10);
    addText(`Duration: ${duration} days`, 10);
    addText(`Number of travellers: ${travelers}`, 10);
    addText(`Budget preference: ${budgetPreference}`, 10);

    if (details.max_budget) {
      addText(
        `Your maximum spending limit: ${formatAmount(details.max_budget)}`,
        10,
        true,
        purple
      );
    }

    // BUDGET BREAKDOWN
    if (details.budget_breakdown) {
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

      if (details.max_budget) {
        const limit = Number(details.max_budget);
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
    if (details.cost_saving_suggestions?.length) {
      addSection("COST-SAVING SUGGESTIONS");

      details.cost_saving_suggestions.forEach((suggestion) => {
        addText(`- ${suggestion}`, 10, false, dark, 6);
      });
    }

    // DAILY ITINERARY
    addSection("YOUR DAILY ITINERARY");

    days.forEach((day, index) => {
      const dayNumber = day.day || index + 1;

      addSubheading(
        `DAY ${dayNumber}${day.title ? ` - ${day.title}` : ""}`
      );

      if (day.description) {
        addText(day.description, 10, false, muted);
      }

      const activities = day.activities || [];

      activities.forEach((activity) => {
        if (typeof activity === "string") {
          addText(`- ${activity}`, 10, false, dark, 6);
        } else {
          const time = activity.time || "";
          const name = activity.activity || activity.name || "";
          const description = activity.description || "";

          addText(
            `${time ? `${time}: ` : ""}${name}`,
            10,
            true
          );

          if (description) {
            addText(description, 9, false, muted, 6);
          }
        }
      });

      if (day.food_suggestions?.length) {
        addText("Food Suggestions:", 10, true, purple);

        day.food_suggestions.forEach((food) => {
          addText(`- ${food}`, 9, false, dark, 6);
        });
      }

      if (day.accommodation) {
        addText(`Accommodation: ${day.accommodation}`, 9);
      }

      y += 5;
    });

    // TRAVEL TIPS
    addSection("TRAVEL TIPS");

    const tips = details.travel_tips || [];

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

    // PAGE NUMBERS AND FOOTERS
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

    const fileName = `${(trip.destination || "Travel")
      .replace(/[^a-z0-9]/gi, "_")}_Roamly_Itinerary.pdf`;

    doc.save(fileName);
  };

  // Generate and copy a public share link
  const shareTrip = async (trip) => {
    const token = localStorage.getItem("roamly_token");

    if (!token) {
      setShareStatus((previous) => ({
        ...previous,
        [trip.id]: "Please log in again."
      }));
      return;
    }

    setSharingTrip(trip.id);
    setShareStatus((previous) => ({
      ...previous,
      [trip.id]: ""
    }));

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/saved-trips/${trip.id}/share`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const shareUrl = response.data.share_url;

      if (!shareUrl) {
        throw new Error("The server did not return a share link.");
      }

      try {
        await navigator.clipboard.writeText(shareUrl);

        setShareStatus((previous) => ({
          ...previous,
          [trip.id]: "Link copied! Share it with your friends."
        }));
      } catch {
        setShareStatus((previous) => ({
          ...previous,
          [trip.id]: `Your share link: ${shareUrl}`
        }));
      }
    } catch (err) {
      setShareStatus((previous) => ({
        ...previous,
        [trip.id]:
          err.response?.data?.detail ||
          err.message ||
          "Unable to create share link."
      }));
    } finally {
      setSharingTrip(null);
    }
  };

  // Delete a saved trip
  const deleteTrip = async (trip) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete your ${trip.destination} trip? This action cannot be undone.`
    );

    if (!confirmed) return;

    const token = localStorage.getItem("roamly_token");

    if (!token) {
      setError("Please log in again to delete this trip.");
      return;
    }

    setDeletingTrip(trip.id);
    setError("");

    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/saved-trips/${trip.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setTrips((previous) =>
        previous.filter((item) => item.id !== trip.id)
      );

      if (expandedTrip === trip.id) {
        setExpandedTrip(null);
      }

      if (editingTrip === trip.id) {
        setEditingTrip(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete this trip. Please try again."
      );
    } finally {
      setDeletingTrip(null);
    }
  };

  return (
    <div className="saved-trips-page">
      <main className="saved-trips-container">

        <div className="saved-top-actions">
          <button className="planner-back-btn" onClick={onBack}>
            ← Back to Planner
          </button>

          <span className="saved-brand">Roamly ✦</span>
        </div>

        <section className="saved-hero">
          <div>
            <span className="eyebrow">✦ YOUR TRAVEL COLLECTION</span>

            <h1>
              Journeys worth
              <span> remembering.</span>
            </h1>

            <p>
              All your favourite adventures, thoughtfully
              saved in one beautiful place.
            </p>
          </div>

          <div className="saved-hero-decoration">
            <span>✈</span>
            <p>Collect moments, not just destinations.</p>
          </div>
        </section>

        <section className="saved-content">

          <div className="saved-section-heading">
            <div>
              <h2>My Saved Trips ♡</h2>
              <p>Your personal collection of travel plans.</p>
            </div>

            {!loading && !error && (
              <span className="saved-count">
                {trips.length}{" "}
                {trips.length === 1 ? "Journey" : "Journeys"}
              </span>
            )}
          </div>

          {loading && (
            <div className="saved-empty-state">
              <div className="saved-empty-icon">✈</div>
              <h2>Gathering your journeys...</h2>
              <p>
                Your saved adventures will appear here shortly.
              </p>
            </div>
          )}

          {error && (
            <div className="error-message">
              {String(error)}
            </div>
          )}

          {!loading && !error && trips.length === 0 && (
            <div className="saved-empty-state">
              <div className="saved-empty-icon">♡</div>
              <h2>Your travel story starts here.</h2>
              <p>
                You haven't saved any trips yet. Create your first
                personalized itinerary and keep it here for later.
              </p>

              <button className="primary-btn" onClick={onBack}>
                ✨ Plan My First Getaway
              </button>
            </div>
          )}

          {!loading && !error && trips.length > 0 && (
            <div className="saved-trip-grid">

              {trips.map((trip) => {
                const details = trip.trip_details || {};
                const days = details.itinerary || [];
                const isExpanded = expandedTrip === trip.id;

                const country =
                  details.country ||
                  trip.destination?.split(",").slice(1).join(",").trim() ||
                  "Country not specified";

                return (
                  <article
                    className="saved-trip-card"
                    key={trip.id}
                  >

                    <div className="saved-trip-image">
                      <img
                        src={
                          destinationImages[trip.id] ||
                          getDestinationImage(trip.destination)
                        }
                        alt={`${trip.destination} destination`}
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src =
                            getDestinationImage(trip.destination);
                        }}
                      />

                      <span className="saved-image-label">
                        ✦ YOUR JOURNEY
                      </span>
                    </div>

                    <div className="saved-trip-body">

                      <div className="saved-trip-title-row">
                        <div>
                          <span className="saved-trip-location">
                            📍 YOUR DESTINATION
                          </span>

                          <h3>{trip.destination}</h3>

                          <p className="saved-trip-country">
                            {country}
                          </p>
                        </div>

                        <span className="saved-heart">♡</span>
                      </div>

                      <p className="saved-trip-overview">
                        {details.overview ||
                          "Your personalized travel adventure."}
                      </p>

                      <div className="saved-trip-stats">
                        <div>
                          <span>✈</span>
                          <strong>
                            {details.days || days.length || "—"}
                          </strong>
                          <small>Days</small>
                        </div>

                        <div>
                          <span>💜</span>
                          <strong>
                            {details.total_estimated_budget || "—"}
                          </strong>
                          <small>Estimated budget</small>
                        </div>
                      </div>

                      <p className="saved-date">
                        Saved on:{" "}
                        {trip.created_at
                          ? new Date(trip.created_at).toLocaleDateString()
                          : "Date unavailable"}
                      </p>

                      {/* EDIT TRIP BUTTON */}
                      <button
                        className="saved-edit-btn"
                        onClick={() => {
                          if (editingTrip === trip.id) {
                            cancelEditing();
                          } else {
                            startEditing(trip);
                          }
                        }}
                      >
                        {editingTrip === trip.id
                          ? "Close Editor ↑"
                          : "✎ Edit Trip"}
                      </button>

                      {/* EDIT TRIP FORM */}
                      {editingTrip === trip.id && (
                        <div className="saved-edit-panel">
                          <h4>Edit Your Journey ✦</h4>

                          {editError && (
                            <div className="error-message">
                              {editError}
                            </div>
                          )}

                          <label>
                            Destination
                            <input
                              name="destination"
                              value={editForm.destination}
                              onChange={handleEditChange}
                              placeholder="e.g. Bali"
                            />
                          </label>

                          <label>
                            Country
                            <input
                              name="country"
                              value={editForm.country}
                              onChange={handleEditChange}
                              placeholder="e.g. Indonesia"
                            />
                          </label>

                          <div className="saved-edit-row">
                            <label>
                              Duration (days)
                              <input
                                type="number"
                                name="days"
                                min="1"
                                max="14"
                                value={editForm.days}
                                onChange={handleEditChange}
                              />
                            </label>

                            <label>
                              Travellers
                              <input
                                type="number"
                                name="travelers"
                                min="1"
                                value={editForm.travelers}
                                onChange={handleEditChange}
                              />
                            </label>
                          </div>

                          <label>
                            Budget Preference
                            <select
                              name="budget"
                              value={editForm.budget}
                              onChange={handleEditChange}
                            >
                              <option value="Budget">Budget</option>
                              <option value="Modest">Modest</option>
                              <option value="Comfortable">Comfortable</option>
                              <option value="Luxury">Luxury</option>
                            </select>
                          </label>

                          <label>
                            Maximum Budget (optional)
                            <input
                              type="number"
                              name="max_budget"
                              min="1"
                              value={editForm.max_budget}
                              onChange={handleEditChange}
                              placeholder="Enter maximum budget"
                            />
                          </label>

                          <label>
                            Interests (comma separated)
                            <input
                              value={editForm.interests.join(", ")}
                              onChange={handleInterestsChange}
                              placeholder="Food, Culture, Adventure"
                            />
                          </label>

                          <label>
                            Special Requirements
                            <textarea
                              name="notes"
                              value={editForm.notes}
                              onChange={handleEditChange}
                              placeholder="Any special travel requirements?"
                              rows="3"
                            />
                          </label>

                          <button
                            className="primary-btn"
                            onClick={() => regenerateItinerary(trip)}
                            disabled={regeneratingTrip}
                          >
                            {regeneratingTrip
                              ? "Regenerating..."
                              : "✨ Regenerate & Update Trip"}
                          </button>

                          <button
                            className="saved-cancel-edit-btn"
                            onClick={cancelEditing}
                            disabled={regeneratingTrip}
                          >
                            Cancel
                          </button>
                        </div>
                      )}

                      {/* OPEN DEDICATED TRIP DETAILS PAGE */}
                      <button
                        className="saved-view-btn"
                        onClick={() => onViewTrip && onViewTrip(trip.id)}
                      >
                        View Trip Details →
                      </button>

                      {/* SHARE TRIP */}
                      <button
                        className="saved-view-btn"
                        onClick={() => shareTrip(trip)}
                        disabled={sharingTrip === trip.id}
                      >
                        {sharingTrip === trip.id
                          ? "Creating link..."
                          : "↗ Share Trip"}
                      </button>

                      {shareStatus[trip.id] && (
                        <p className="share-status">
                          {shareStatus[trip.id]}
                        </p>
                      )}

                      {/* VIEW ITINERARY */}
                      <button
                        className="saved-view-btn"
                        onClick={() => toggleItinerary(trip.id)}
                      >
                        {isExpanded
                          ? "Hide Itinerary ↑"
                          : "View Full Itinerary →"}
                      </button>

                      {isExpanded && (
                        <div className="saved-itinerary-details">

                          <h4>Your Travel Schedule</h4>

                          {days.map((day, index) => (
                            <div
                              className="saved-day"
                              key={day.day || index}
                            >
                              <span>DAY {day.day || index + 1}</span>
                              <h5>{day.title}</h5>

                              <strong>Things to do</strong>

                              <ul>
                                {(day.activities || []).map(
                                  (activity, activityIndex) => (
                                    <li key={activityIndex}>
                                      {typeof activity === "string"
                                        ? activity
                                        : activity.activity ||
                                          activity.name ||
                                          activity.description ||
                                          ""}
                                    </li>
                                  )
                                )}
                              </ul>

                              <strong>Food suggestions</strong>

                              <ul>
                                {(day.food_suggestions || []).map(
                                  (food, index) => (
                                    <li key={index}>{food}</li>
                                  )
                                )}
                              </ul>

                              <p>
                                <strong>Estimated cost:</strong>{" "}
                                {day.estimated_cost || "Not specified"}
                              </p>
                            </div>
                          ))}

                          <div className="saved-travel-tips">
                            <h4>Travel Tips ✦</h4>

                            <ul>
                              {(details.travel_tips || []).map(
                                (tip, index) => (
                                  <li key={index}>{tip}</li>
                                )
                              )}
                            </ul>
                          </div>

                          <button
                            className="primary-btn"
                            onClick={() => downloadPDF(trip)}
                          >
                            ↓ Download Itinerary PDF
                          </button>

                        </div>
                      )}

                      {/* DELETE TRIP */}
                      <button
                        className="delete-trip-btn"
                        onClick={() => deleteTrip(trip)}
                        disabled={deletingTrip === trip.id}
                      >
                        {deletingTrip === trip.id
                          ? "Deleting..."
                          : "🗑 Delete Trip"}
                      </button>

                    </div>
                  </article>
                );
              })}

            </div>
          )}

        </section>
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

export default SavedTrips;
