
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { jsPDF } from "jspdf";
import { motion } from "framer-motion";
import { Share2, Download } from "lucide-react";

const API = `${import.meta.env.VITE_API_URL}/api/saved-trips`;

function TripDetails({ onBack }) {
  const { tripId } = useParams();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    fetchTrip();
  }, [tripId]);

  const fetchTrip = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("roamly_token");

      const response = await axios.get(`${API}/${tripId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setTrip(response.data.trip);
    } catch (err) {
      console.error("Error fetching trip:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load this trip. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getActivityText = (activity) => {
    if (typeof activity === "string") return activity;

    return activity?.name ||
      activity?.activity ||
      JSON.stringify(activity);
  };

  const getFoodText = (food) => {
    if (typeof food === "string") return food;

    return food?.name ||
      food?.item ||
      JSON.stringify(food);
  };

  if (loading) {
    return (
      <div style={styles.center}>
        <div style={styles.loadingIcon}>✈️</div>
        <h2>Preparing your adventure...</h2>
        <p>Roamly is getting your travel details ready.</p>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div style={styles.center}>
        <div style={styles.loadingIcon}>🧳</div>
        <h2>Trip Not Found</h2>
        <p>{error || "This trip could not be found."}</p>
        <button style={styles.primaryButton} onClick={onBack}>
          ← Go Back
        </button>
      </div>
    );
  }

  const details = trip.trip_details || {};
  const itinerary = details.itinerary || [];

  const getSummary = () => {
    let summary = `ROAMLY - MY TRAVEL PLAN\n`;
    summary += `${trip.destination}\n\n`;

    summary += `Country: ${details.country || "Not specified"}\n`;
    summary += `Duration: ${details.days || "Not specified"} days\n`;
    summary += `Travellers: ${details.travelers || "Not specified"}\n`;
    summary += `Budget: ${details.budget || "Not specified"}\n\n`;

    if (details.overview) {
      summary += `ABOUT THE TRIP\n${details.overview}\n\n`;
    }

    itinerary.forEach((day, index) => {
      summary += `DAY ${day.day || index + 1}: ${day.title || ""}\n`;

      if (day.description) {
        summary += `${day.description}\n`;
      }

      (day.activities || []).forEach((activity) => {
        summary += `- ${getActivityText(activity)}\n`;

        if (typeof activity === "object" && activity.description) {
          summary += `  ${activity.description}\n`;
        }
      });

      if (day.food_suggestions?.length) {
        summary += "\nFood Suggestions:\n";

        day.food_suggestions.forEach((food) => {
          summary += `- ${getFoodText(food)}\n`;
        });
      }

      if (day.estimated_cost) {
        summary += `Estimated Cost: ${day.estimated_cost}\n`;
      }

      summary += "\n";
    });

    if (details.travel_tips?.length) {
      summary += "TRAVEL TIPS\n";

      details.travel_tips.forEach((tip) => {
        summary += `- ${tip}\n`;
      });

      summary += "\n";
    }

    if (details.cost_saving_suggestions?.length) {
      summary += "MONEY-SAVING SUGGESTIONS\n";

      details.cost_saving_suggestions.forEach((item) => {
        summary += `- ${item}\n`;
      });
    }

    summary += "\nMade with love by Roamly";

    return summary;
  };

  const handleShare = async () => {
    try {
      setSharing(true);

      const summary = getSummary();

      if (navigator.share) {
        await navigator.share({
          title: `${trip.destination} Travel Plan`,
          text: summary
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
        alert("Trip summary copied successfully!");
      } else {
        alert("Sharing is not supported by this browser.");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Sharing error:", err);
        alert("Unable to share the trip summary.");
      }
    } finally {
      setSharing(false);
    }
  };

  // LAVENDER-THEMED PDF EXPORT
  const handleDownloadPDF = () => {
    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const lavender = [128, 102, 189];
    const lightLavender = [242, 238, 252];
    const paleLavender = [250, 248, 255];
    const dark = [48, 40, 67];
    const muted = [116, 106, 137];
    const white = [255, 255, 255];

    let y = 20;

    const drawPageHeader = () => {
      pdf.setFillColor(...paleLavender);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");

      pdf.setFillColor(...lavender);
      pdf.rect(0, 0, pageWidth, 4, "F");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(...lavender);
      pdf.text("ROAMLY", 17, 15);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...muted);
      pdf.text("YOUR PERSONAL TRAVEL COMPANION", pageWidth - 17, 15, {
        align: "right"
      });

      pdf.setDrawColor(225, 218, 241);
      pdf.line(17, 20, pageWidth - 17, 20);
    };

    const addPage = () => {
      pdf.addPage();
      drawPageHeader();
      y = 30;
    };

    const checkSpace = (height) => {
      if (y + height > pageHeight - 20) {
        addPage();
      }
    };

    const addWrappedText = (
      text,
      size = 10,
      bold = false,
      color = dark,
      indent = 0
    ) => {
      if (text === null || text === undefined || text === "") return;

      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(...color);

      const lines = pdf.splitTextToSize(
        String(text),
        pageWidth - 34 - indent
      );

      const lineHeight = size * 0.42 + 2;
      const requiredHeight = lines.length * lineHeight + 3;

      checkSpace(requiredHeight);

      pdf.text(lines, 17 + indent, y);
      y += requiredHeight;
    };

    const addSection = (heading) => {
      checkSpace(18);

      y += 4;

      pdf.setFillColor(...lightLavender);
      pdf.roundedRect(17, y - 5, pageWidth - 34, 12, 2, 2, "F");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(...lavender);
      pdf.text(heading.toUpperCase(), 22, y + 2.5);

      y += 16;
    };

    const addBullet = (text) => {
      addWrappedText(`• ${text}`, 10, false, dark, 2);
    };

    // FIRST PAGE
    drawPageHeader();

    pdf.setFillColor(...lightLavender);
    pdf.roundedRect(17, 28, pageWidth - 34, 54, 5, 5, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(...lavender);
    pdf.text("YOUR SAVED ADVENTURE", pageWidth / 2, 41, {
      align: "center"
    });

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);
    pdf.setTextColor(...dark);

    const destinationLines = pdf.splitTextToSize(
      trip.destination || "Your Destination",
      pageWidth - 50
    );

    pdf.text(destinationLines, pageWidth / 2, 54, {
      align: "center"
    });

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(...muted);
    pdf.text(
      details.country || "Your next destination awaits",
      pageWidth / 2,
      72,
      { align: "center" }
    );

    y = 94;

    // TRIP INFORMATION
    const statItems = [
      ["DURATION", `${details.days || "—"} Days`],
      ["TRAVELLERS", `${details.travelers || "—"}`],
      ["BUDGET", `${details.budget || "—"}`]
    ];

    const gap = 4;
    const cardWidth = (pageWidth - 34 - gap * 2) / 3;

    statItems.forEach((item, index) => {
      const x = 17 + index * (cardWidth + gap);

      pdf.setFillColor(...white);
      pdf.roundedRect(x, y, cardWidth, 23, 3, 3, "F");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7);
      pdf.setTextColor(...muted);
      pdf.text(item[0], x + cardWidth / 2, y + 8, {
        align: "center"
      });

      pdf.setFontSize(9);
      pdf.setTextColor(...lavender);
      pdf.text(
        pdf.splitTextToSize(item[1], cardWidth - 4),
        x + cardWidth / 2,
        y + 16,
        { align: "center" }
      );
    });

    y += 34;

    if (details.overview) {
      addSection("About Your Trip");
      addWrappedText(details.overview, 10, false, dark);
    }

    // DAILY ITINERARY
    if (itinerary.length) {
      addSection("Your Daily Itinerary");

      itinerary.forEach((day, index) => {
        checkSpace(25);

        pdf.setFillColor(...lightLavender);
        pdf.roundedRect(17, y - 5, pageWidth - 34, 13, 2, 2, "F");

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.setTextColor(...lavender);

        pdf.text(
          `DAY ${day.day || index + 1}: ${day.title || "Travel Day"}`,
          22,
          y + 3
        );

        y += 16;

        if (day.description) {
          addWrappedText(day.description, 9, false, muted);
        }

        if (day.activities?.length) {
          addWrappedText("Activities", 10, true, lavender);

          day.activities.forEach((activity) => {
            addBullet(getActivityText(activity));

            if (
              typeof activity === "object" &&
              activity.description
            ) {
              addWrappedText(
                activity.description,
                9,
                false,
                muted,
                5
              );
            }
          });
        }

        if (day.food_suggestions?.length) {
          addWrappedText("Food Suggestions", 10, true, lavender);

          day.food_suggestions.forEach((food) => {
            addBullet(getFoodText(food));
          });
        }

        if (day.estimated_cost) {
          checkSpace(12);

          pdf.setFillColor(...paleLavender);
          pdf.roundedRect(17, y - 3, pageWidth - 34, 10, 2, 2, "F");

          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(9);
          pdf.setTextColor(...lavender);
          pdf.text(
            `Estimated Cost: ${day.estimated_cost}`,
            22,
            y + 3
          );

          y += 13;
        }

        y += 5;

        pdf.setDrawColor(225, 218, 241);
        pdf.line(17, y, pageWidth - 17, y);

        y += 8;
      });
    }

    // TRAVEL TIPS
    if (details.travel_tips?.length) {
      addSection("Travel Tips");

      details.travel_tips.forEach((tip) => {
        addBullet(tip);
      });
    }

    // MONEY-SAVING SUGGESTIONS
    if (details.cost_saving_suggestions?.length) {
      addSection("Money-Saving Suggestions");

      details.cost_saving_suggestions.forEach((item) => {
        addBullet(item);
      });
    }

    // FOOTER ON ALL PAGES
    const totalPages = pdf.internal.getNumberOfPages();

    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);

      pdf.setDrawColor(225, 218, 241);
      pdf.line(17, pageHeight - 15, pageWidth - 17, pageHeight - 15);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...muted);

      pdf.text("Made with love by Roamly", 17, pageHeight - 9);

      pdf.text(
        `Page ${i} of ${totalPages}`,
        pageWidth - 17,
        pageHeight - 9,
        { align: "right" }
      );
    }

    const fileName = `${(trip.destination || "Travel")
      .replace(/[^a-z0-9]/gi, "-")}-Travel-Plan.pdf`;

    pdf.save(fileName);
  };

  return (
    <motion.div
      className="trip-details-page"
      style={styles.page}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.header
        style={styles.header}
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <button style={styles.backButton} onClick={onBack}>
          ← Back to Saved Trips
        </button>

        <h2 style={styles.logo}>Roamly <span>✈</span></h2>

        <div style={styles.headerTag}>MY TRAVEL PLAN</div>
      </motion.header>

      <main style={styles.container}>
        {/* HERO */}
        <motion.section
          style={styles.hero}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div style={styles.heroDecoration}>✦</div>
          <div style={styles.heroDecorationTwo}>✈</div>

          <div style={styles.heroContent}>
            <div style={styles.eyebrow}>
              <span>✦</span> YOUR SAVED ADVENTURE
            </div>

            <h1 style={styles.destination}>
              {trip.destination}
            </h1>

            <p style={styles.country}>
              <span>⌖</span> {details.country || "Your next destination"}
            </p>

            <p style={styles.heroSubtitle}>
              Your journey, beautifully planned with Roamly.
            </p>
          </div>

          <div style={styles.stats}>
            <div style={styles.statCard}>
              <div style={styles.statIcon}>📅</div>
              <strong>{details.days || "—"}</strong>
              <span>Days</span>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statIcon}>👥</div>
              <strong>{details.travelers || "—"}</strong>
              <span>Travellers</span>
            </div>

            <div style={styles.statCard}>
              <div style={styles.statIcon}>💜</div>
              <strong style={styles.budgetValue}>
                {details.budget || "—"}
              </strong>
              <span>Budget</span>
            </div>
          </div>

          <div style={{
            ...styles.actions,
            display: "flex",
            visibility: "visible",
            opacity: 1,
            position: "relative",
            zIndex: 100,
            minHeight: "55px"
          }}>
            <motion.button
              style={styles.primaryButton}
              onClick={handleShare}
              disabled={sharing}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
            >
              <span>✈️</span>
              {sharing ? "Sharing..." : "Share Trip"}
            </motion.button>

            <motion.button
              style={styles.secondaryButton}
              onClick={handleDownloadPDF}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
            >
              <span>📄</span>
              Download PDF
            </motion.button>
          </div>
        </motion.section>

        {/* TRIP OVERVIEW */}
        {details.overview && (
          <motion.section
            style={styles.card}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
          >
            <div style={styles.sectionHeading}>
              <div style={styles.sectionIcon}>✧</div>
              <div>
                <p style={styles.sectionEyebrow}>THE BIG PICTURE</p>
                <h2>About Your Trip</h2>
              </div>
            </div>

            <p style={styles.overviewText}>
              {details.overview}
            </p>
          </motion.section>
        )}

        {/* DAILY ITINERARY */}
        <motion.section
          style={styles.card}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.45 }}
        >
          <div style={styles.sectionHeading}>
            <div style={styles.sectionIcon}>🗓</div>
            <div>
              <p style={styles.sectionEyebrow}>MAKE EVERY MOMENT COUNT</p>
              <h2>Your Daily Itinerary</h2>
            </div>
          </div>

          {itinerary.length > 0 ? (
            <div style={styles.itineraryList}>
              {itinerary.map((day, index) => (
                <motion.div
                  key={index}
                  style={styles.dayCard}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                >
                  <div style={styles.dayHeader}>
                    <div style={styles.dayNumber}>
                      {String(day.day || index + 1).padStart(2, "0")}
                    </div>

                    <div style={styles.dayTitleArea}>
                      <span style={styles.dayLabel}>
                        DAY {day.day || index + 1}
                      </span>
                      <h3>{day.title || "Your Adventure"}</h3>
                    </div>
                  </div>

                  {day.description && (
                    <p style={styles.dayDescription}>
                      {day.description}
                    </p>
                  )}

                  {day.activities?.length > 0 && (
                    <div style={styles.daySection}>
                      <h4>
                        <span>✦</span> Activities
                      </h4>

                      <div style={styles.activityList}>
                        {day.activities.map((activity, i) => (
                          <div key={i} style={styles.activityItem}>
                            <span style={styles.activityDot}>✧</span>

                            <div>
                              <p style={styles.activityText}>
                                {getActivityText(activity)}
                              </p>

                              {typeof activity === "object" &&
                                activity.description && (
                                  <p style={styles.activityDescription}>
                                    {activity.description}
                                  </p>
                                )}

                              {typeof activity === "object" &&
                                activity.time && (
                                  <span style={styles.activityTime}>
                                    ◷ {activity.time}
                                  </span>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {day.food_suggestions?.length > 0 && (
                    <div style={styles.foodBox}>
                      <h4 style={styles.foodHeading}>🍽 Food to Try</h4>

                      <ul style={styles.foodList}>
                        {day.food_suggestions.map((food, i) => (
                          <li key={i} style={{ marginBottom: "5px" }}>
                            {getFoodText(food)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {day.accommodation && (
                    <p style={styles.accommodation}>
                      🏨 <strong>Accommodation:</strong> {day.accommodation}
                    </p>
                  )}

                  {day.estimated_cost && (
                    <div style={styles.costRow}>
                      <span>Estimated daily cost</span>
                      <strong>{day.estimated_cost}</strong>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          ) : (
            <p style={styles.emptyText}>
              No daily itinerary available for this trip.
            </p>
          )}
        </motion.section>

        {/* TRAVEL TIPS */}
        {details.travel_tips?.length > 0 && (
          <motion.section
            style={styles.card}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
          >
            <div style={styles.sectionHeading}>
              <div style={styles.sectionIcon}>💡</div>
              <div>
                <p style={styles.sectionEyebrow}>A LITTLE EXTRA HELP</p>
                <h2>Travel Tips</h2>
              </div>
            </div>

            <div style={styles.tipList}>
              {details.travel_tips.map((tip, index) => (
                <div key={index} style={styles.tipItem}>
                  <span>✦</span>
                  <p style={styles.tipText}>{tip}</p>
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {/* MONEY-SAVING SUGGESTIONS */}
        {details.cost_saving_suggestions?.length > 0 && (
          <motion.section
            style={styles.card}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45 }}
          >
            <div style={styles.sectionHeading}>
              <div style={styles.sectionIcon}>💰</div>
              <div>
                <p style={styles.sectionEyebrow}>TRAVEL SMARTER</p>
                <h2>Money-Saving Suggestions</h2>
              </div>
            </div>

            <div style={styles.tipList}>
              {details.cost_saving_suggestions.map((item, index) => (
                <div key={index} style={styles.tipItem}>
                  <span>✧</span>
                  <p style={styles.tipText}>{item}</p>
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {/* BOTTOM ACTION */}
        <motion.section
          style={styles.bottomBanner}
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
        >
          <div>
            <h2>Your next adventure is waiting!</h2>
            <p>Keep exploring with Roamly.</p>
          </div>

          <button style={styles.bannerButton} onClick={onBack}>
            Back to My Trips →
          </button>
        </motion.section>

        <p style={styles.footer}>
          Made with <span>♥</span> by Roamly
        </p>
      </main>
    </motion.div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#faf9ff",
    color: "#29243a",
    fontFamily: "'DM Sans', sans-serif",
    paddingBottom: "30px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    padding: "17px 6%",
    background: "#ffffff",
    boxShadow: "0 3px 18px rgba(80, 60, 120, 0.06)"
  },

  logo: {
    color: "#8066BD",
    fontFamily: "'Playfair Display', serif",
    fontSize: "25px",
    margin: 0
  },

  headerTag: {
    color: "#8066BD",
    background: "#F2EEFC",
    borderRadius: "20px",
    padding: "8px 14px",
    fontSize: "10px",
    fontWeight: "800",
    letterSpacing: "1px"
  },

  backButton: {
    border: "none",
    background: "transparent",
    color: "#8066BD",
    fontSize: "13px",
    fontWeight: "700",
    cursor: "pointer"
  },

  container: {
    maxWidth: "1000px",
    width: "90%",
    margin: "35px auto"
  },

  hero: {
    position: "relative",
    overflow: "hidden",
    background: "linear-gradient(135deg, #E6E6FA 0%, #F1EAFE 55%, #F9F4FF 100%)",
    border: "1px solid #E9E0F8",
    borderRadius: "28px",
    padding: "42px 30px 30px",
    textAlign: "center",
    marginBottom: "28px",
    boxShadow: "0 12px 35px rgba(112, 85, 165, 0.10)"
  },

  heroDecoration: {
    position: "absolute",
    top: "25px",
    left: "8%",
    fontSize: "35px",
    color: "rgba(128, 102, 189, 0.22)"
  },

  heroDecorationTwo: {
    position: "absolute",
    top: "35px",
    right: "9%",
    fontSize: "35px",
    color: "rgba(128, 102, 189, 0.22)",
    transform: "rotate(-15deg)"
  },

  heroContent: {
    position: "relative",
    zIndex: 1
  },

  eyebrow: {
    display: "inline-block",
    color: "#8066BD",
    background: "rgba(255,255,255,0.65)",
    padding: "8px 15px",
    borderRadius: "30px",
    fontWeight: "800",
    letterSpacing: "1.7px",
    fontSize: "10px"
  },

  destination: {
    fontFamily: "'Playfair Display', serif",
    color: "#392D55",
    fontSize: "clamp(34px, 6vw, 53px)",
    margin: "17px 0 5px",
    fontWeight: "700"
  },

  country: {
    color: "#8066BD",
    fontSize: "16px",
    fontWeight: "700",
    margin: "5px 0"
  },

  heroSubtitle: {
    color: "#776B91",
    fontSize: "13px",
    marginTop: "10px"
  },

  stats: {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "13px",
    margin: "30px auto 25px",
    maxWidth: "600px"
  },

  statCard: {
    flex: "1 1 135px",
    maxWidth: "180px",
    minWidth: "115px",
    background: "rgba(255,255,255,0.83)",
    border: "1px solid rgba(255,255,255,0.9)",
    borderRadius: "17px",
    padding: "15px 10px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "5px",
    boxShadow: "0 4px 14px rgba(100, 75, 145, 0.06)"
  },

  statIcon: {
    fontSize: "21px",
    marginBottom: "3px"
  },

  budgetValue: {
    color: "#8066BD",
    fontSize: "15px",
    overflowWrap: "anywhere"
  },

  actions: {
    display: "flex",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "12px"
  },

  primaryButton: {
    background: "linear-gradient(135deg, #8066BD, #9B82D0)",
    color: "#fff",
    border: "none",
    padding: "13px 24px",
    borderRadius: "12px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "13px",
    boxShadow: "0 5px 14px rgba(128, 102, 189, 0.22)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px"
  },

  secondaryButton: {
    background: "#fff",
    color: "#8066BD",
    border: "1px solid #D8CBEF",
    padding: "13px 24px",
    borderRadius: "12px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "13px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px"
  },

  card: {
    background: "#fff",
    padding: "30px",
    border: "1px solid #F0EBF8",
    borderRadius: "22px",
    marginBottom: "23px",
    boxShadow: "0 5px 22px rgba(80, 60, 120, 0.045)",
    lineHeight: "1.8"
  },

  sectionHeading: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    marginBottom: "22px"
  },

  sectionIcon: {
    width: "47px",
    height: "47px",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#F1ECFC",
    color: "#8066BD",
    borderRadius: "15px",
    fontSize: "21px"
  },

  sectionEyebrow: {
    color: "#9A88B9",
    fontSize: "9px",
    fontWeight: "800",
    letterSpacing: "1.5px",
    margin: "0 0 2px"
  },

  overviewText: {
    color: "#6E647E",
    fontSize: "14px",
    lineHeight: "1.9",
    margin: 0
  },

  itineraryList: {
    display: "flex",
    flexDirection: "column",
    gap: "18px"
  },

  dayCard: {
    background: "#FCFAFF",
    border: "1px solid #EDE6F8",
    borderRadius: "18px",
    padding: "22px",
    overflow: "hidden"
  },

  dayHeader: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
    paddingBottom: "15px",
    borderBottom: "1px solid #EDE6F8"
  },

  dayNumber: {
    width: "49px",
    height: "49px",
    flexShrink: 0,
    borderRadius: "15px",
    background: "#EAE2FA",
    color: "#8066BD",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "17px",
    fontWeight: "800"
  },

  dayTitleArea: {
    flex: 1
  },

  dayLabel: {
    color: "#9A88B9",
    fontSize: "9px",
    fontWeight: "800",
    letterSpacing: "1.5px"
  },

  dayDescription: {
    color: "#776C89",
    fontSize: "13px",
    margin: "16px 0"
  },

  daySection: {
    marginTop: "19px"
  },

  activityList: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    marginTop: "12px"
  },

  activityItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "11px"
  },

  activityDot: {
    color: "#9B82D0",
    fontSize: "17px",
    marginTop: "1px"
  },

  activityText: {
    color: "#514762",
    fontSize: "13px",
    lineHeight: "1.7",
    margin: 0
  },

  activityDescription: {
    color: "#8A7D9F",
    fontSize: "12px",
    margin: "4px 0"
  },

  activityTime: {
    display: "inline-block",
    color: "#8066BD",
    fontSize: "10px",
    fontWeight: "700",
    marginTop: "5px"
  },

  foodBox: {
    background: "#F4F0FC",
    borderRadius: "13px",
    padding: "15px 18px",
    marginTop: "20px"
  },

  foodHeading: {
    color: "#7156AA",
    fontSize: "16px",
    margin: "0 0 8px"
  },

  foodList: {
    color: "#625675",
    fontSize: "13px",
    paddingLeft: "20px",
    marginBottom: 0,
    lineHeight: "1.7"
  },

  accommodation: {
    color: "#75668D",
    fontSize: "12px",
    marginTop: "15px"
  },

  costRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    background: "#F0EAFB",
    color: "#8066BD",
    padding: "12px 15px",
    borderRadius: "11px",
    marginTop: "18px",
    fontSize: "12px"
  },

  tipList: {
    display: "flex",
    flexDirection: "column",
    gap: "13px"
  },

  tipItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    background: "#FCFAFF",
    border: "1px solid #F0EAF8",
    borderRadius: "12px",
    padding: "13px 15px"
  },

  tipText: {
    color: "#655A78",
    fontSize: "13px",
    lineHeight: "1.7",
    margin: 0
  },

  emptyText: {
    color: "#8A7D9F",
    fontSize: "13px"
  },

  bottomBanner: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "18px",
    padding: "25px 28px",
    background: "linear-gradient(120deg, #E9E2F9, #F5EFFF)",
    border: "1px solid #E9E0F8",
    borderRadius: "20px",
    marginTop: "28px"
  },

  bannerButton: {
    background: "#8066BD",
    color: "#fff",
    border: "none",
    borderRadius: "11px",
    padding: "12px 18px",
    fontWeight: "700",
    fontSize: "12px",
    cursor: "pointer"
  },

  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    background: "#faf9ff",
    padding: "25px",
    color: "#493866"
  },

  loadingIcon: {
    width: "70px",
    height: "70px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#EDE6FA",
    borderRadius: "22px",
    fontSize: "32px",
    marginBottom: "15px"
  },

  footer: {
    textAlign: "center",
    padding: "25px",
    color: "#9A8EAE",
    fontSize: "12px"
  }
};

export default TripDetails;
