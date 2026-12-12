
import { useEffect, useState } from "react";
import axios from "axios";
import { jsPDF } from "jspdf";

const API = `${import.meta.env.VITE_API_URL}/api/packing`;

function SavedPackingLists({ onBack }) {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);

  const token = localStorage.getItem("roamly_token");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    fetchLists();
  }, []);

  const fetchLists = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`${API}/saved`, { headers });
      setLists(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load your saved packing lists."
      );
    } finally {
      setLoading(false);
    }
  };

  const getItemId = (category, item, index) =>
    `${category.name}-${item.name}-${index}`;

  // Start editing a packing list
  const startEditing = (list) => {
    setEditingId(list.id);

    setEditDraft({
      ...list,
      categories: (list.categories || []).map((category) => ({
        ...category,
        items: (category.items || []).map((item) => ({ ...item })),
      })),
      checked_items: [...(list.checked_items || [])],
    });

    setExpandedId(list.id);
    setError("");
  };

  // Update basic trip details
  const updateField = (field, value) => {
    setEditDraft((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Update a category name
  const updateCategory = (categoryIndex, value) => {
    setEditDraft((previous) => ({
      ...previous,
      categories: previous.categories.map((category, index) =>
        index === categoryIndex
          ? { ...category, name: value }
          : category
      ),
    }));
  };

  // Update an item field
  const updateItem = (categoryIndex, itemIndex, field, value) => {
    setEditDraft((previous) => ({
      ...previous,
      categories: previous.categories.map((category, cIndex) => {
        if (cIndex !== categoryIndex) return category;

        return {
          ...category,
          items: category.items.map((item, iIndex) =>
            iIndex === itemIndex
              ? { ...item, [field]: value }
              : item
          ),
        };
      }),
    }));
  };

  // Add a new category
  const addCategory = () => {
    setEditDraft((previous) => ({
      ...previous,
      categories: [
        ...previous.categories,
        {
          name: "New Category",
          items: [],
        },
      ],
    }));
  };

  // Remove a category
  const removeCategory = (categoryIndex) => {
    setEditDraft((previous) => ({
      ...previous,
      categories: previous.categories.filter(
        (_, index) => index !== categoryIndex
      ),
    }));
  };

  // Add an item to a category
  const addItem = (categoryIndex) => {
    setEditDraft((previous) => ({
      ...previous,
      categories: previous.categories.map((category, index) =>
        index === categoryIndex
          ? {
              ...category,
              items: [
                ...category.items,
                {
                  name: "New Item",
                  quantity: "1",
                  reason: "",
                },
              ],
            }
          : category
      ),
    }));
  };

  // Remove an item
  const removeItem = (categoryIndex, itemIndex) => {
    setEditDraft((previous) => ({
      ...previous,
      categories: previous.categories.map((category, index) =>
        index === categoryIndex
          ? {
              ...category,
              items: category.items.filter(
                (_, i) => i !== itemIndex
              ),
            }
          : category
      ),
    }));
  };

  // Save edited packing list
  const saveChanges = async () => {
    if (!editDraft) return;

    if (!editDraft.destination.trim() || !editDraft.country.trim()) {
      setError("Please enter both destination and country.");
      return;
    }

    if (!Number.isInteger(Number(editDraft.duration)) ||
        Number(editDraft.duration) < 1 ||
        Number(editDraft.duration) > 365) {
      setError("Duration must be between 1 and 365 days.");
      return;
    }

    const hasEmptyCategory = editDraft.categories.some(
      (category) => !category.name.trim()
    );

    const hasEmptyItem = editDraft.categories.some((category) =>
      category.items.some((item) => !item.name.trim())
    );

    if (hasEmptyCategory || hasEmptyItem) {
      setError("Please fill in all category and item names.");
      return;
    }

    // Preserve checked status for items that remain in the same position.
    const originalList = lists.find(
      (list) => list.id === editingId
    );

    const newCheckedItems = [];

    editDraft.categories.forEach((category, categoryIndex) => {
      category.items.forEach((item, itemIndex) => {
        const oldCategory = originalList?.categories?.[categoryIndex];
        const oldItem = oldCategory?.items?.[itemIndex];

        if (oldCategory && oldItem) {
          const oldId = getItemId(
            oldCategory,
            oldItem,
            itemIndex
          );

          if ((originalList.checked_items || []).includes(oldId)) {
            newCheckedItems.push(
              getItemId(category, item, itemIndex)
            );
          }
        }
      });
    });

    try {
      setUpdating(true);
      setError("");

      const payload = {
        destination: editDraft.destination.trim(),
        country: editDraft.country.trim(),
        duration: Number(editDraft.duration),
        season: editDraft.season,
        categories: editDraft.categories,
        checked_items: newCheckedItems,
      };

      await axios.put(
        `${API}/update/${editingId}`,
        payload,
        { headers }
      );

      setLists((previous) =>
        previous.map((list) =>
          list.id === editingId
            ? { ...list, ...payload }
            : list
        )
      );

      setEditingId(null);
      setEditDraft(null);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save your changes. Please try again."
      );
    } finally {
      setUpdating(false);
    }
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft(null);
    setError("");
  };

  // Toggle packed item
  const toggleItem = async (list, itemId) => {
    const updatedChecked = list.checked_items || [];

    const newChecked = updatedChecked.includes(itemId)
      ? updatedChecked.filter((id) => id !== itemId)
      : [...updatedChecked, itemId];

    const updatedList = {
      ...list,
      checked_items: newChecked,
    };

    setLists((previous) =>
      previous.map((item) =>
        item.id === list.id ? updatedList : item
      )
    );

    try {
      setUpdating(true);

      await axios.put(
        `${API}/update/${list.id}`,
        {
          destination: list.destination,
          country: list.country,
          duration: list.duration,
          season: list.season,
          categories: list.categories,
          checked_items: newChecked,
        },
        { headers }
      );
    } catch (err) {
      setError("Could not update your packing progress. Please try again.");
      fetchLists();
    } finally {
      setUpdating(false);
    }
  };

  // Delete packing list
  const deleteList = async (id) => {
    if (!window.confirm("Are you sure you want to delete this packing list?")) {
      return;
    }

    try {
      await axios.delete(`${API}/delete/${id}`, { headers });

      setLists((previous) =>
        previous.filter((list) => list.id !== id)
      );

      if (expandedId === id) {
        setExpandedId(null);
      }

      if (editingId === id) {
        cancelEditing();
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete this packing list."
      );
    }
  };

  // Download as TXT
  const downloadList = (list) => {
    let content = "ROAMLY - PACKING CHECKLIST\n";
    content += `Destination: ${list.destination}, ${list.country}\n`;
    content += `Duration: ${list.duration} days\n`;
    content += `Season: ${list.season}\n`;
    content += "====================================\n\n";

    (list.categories || []).forEach((category) => {
      content += `${category.name || "Packing Essentials"}\n`;

      (category.items || []).forEach((item, index) => {
        const itemId = getItemId(category, item, index);
        const checked = (list.checked_items || []).includes(itemId);

        content += `${checked ? "✓" : "☐"} ${item.name}\n`;
        if (item.quantity) content += `    Quantity: ${item.quantity}\n`;
        if (item.reason) content += `    ${item.reason}\n`;
      });

      content += "\n";
    });

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${list.destination}-packing-checklist.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

  // Download as PDF
  const downloadPDF = (list) => {
    try {
      const doc = new jsPDF();

      let y = 20;
      const pageHeight = doc.internal.pageSize.height;
      const pageWidth = doc.internal.pageSize.width;

      const addText = (text, size = 11, style = "normal", indent = 0) => {
        doc.setFont("helvetica", style);
        doc.setFontSize(size);

        const lines = doc.splitTextToSize(
          String(text),
          pageWidth - 40 - indent
        );

        const lineHeight = size * 0.45 + 2;

        lines.forEach((line) => {
          if (y > pageHeight - 18) {
            doc.addPage();
            y = 20;
          }

          doc.text(line, 20 + indent, y);
          y += lineHeight;
        });
      };

      doc.setTextColor(91, 68, 127);
      addText("ROAMLY", 23, "bold");

      doc.setTextColor(70, 55, 95);
      addText("PACKING CHECKLIST", 16, "bold");

      y += 4;

      addText(`Destination: ${list.destination}, ${list.country}`);
      addText(`Duration: ${list.duration} days`);
      addText(`Season: ${list.season}`);

      y += 5;

      const total = (list.categories || []).reduce(
        (sum, category) => sum + (category.items || []).length,
        0
      );

      const checked = (list.checked_items || []).length;

      doc.setTextColor(91, 68, 127);
      addText(`Packing Progress: ${checked} of ${total} items packed`, 12, "bold");

      y += 5;

      (list.categories || []).forEach((category) => {
        doc.setTextColor(114, 90, 155);
        addText(category.name || "Packing Essentials", 13, "bold");

        (category.items || []).forEach((item, index) => {
          const itemId = getItemId(category, item, index);
          const isChecked = (list.checked_items || []).includes(itemId);

          doc.setTextColor(70, 55, 95);
          addText(`${isChecked ? "TICK" : "TODO"} - ${item.name}`, 10);

          if (item.quantity) {
            doc.setTextColor(120, 110, 135);
            addText(`Quantity: ${item.quantity}`, 9, "normal", 5);
          }

          if (item.reason) {
            doc.setTextColor(120, 110, 135);
            addText(item.reason, 9, "normal", 5);
          }

          y += 1;
        });

        y += 4;
      });

      doc.save(`${list.destination}-packing-checklist.pdf`);
    } catch (err) {
      console.error("PDF download error:", err);
      setError("Unable to generate PDF. Please try again.");
    }
  };

  const getProgress = (list) => {
    let total = 0;

    (list.categories || []).forEach((category) => {
      total += (category.items || []).length;
    });

    const checked = (list.checked_items || []).length;

    return {
      total,
      checked,
      percentage: total ? Math.round((checked / total) * 100) : 0,
    };
  };

  return (
    <div className="saved-packing-page">
      <style>{`
        .saved-packing-page {
          min-height: 100vh;
          padding: 35px 7%;
          background: linear-gradient(135deg, #faf8ff, #f0edff);
          color: #40345d;
          font-family: inherit;
        }

        .saved-packing-back {
          border: none;
          background: white;
          color: #7256a8;
          padding: 11px 20px;
          border-radius: 12px;
          cursor: pointer;
          font-weight: 600;
          margin-bottom: 35px;
        }

        .saved-packing-header {
          text-align: center;
          margin-bottom: 38px;
        }

        .saved-packing-header h1 {
          font-size: 34px;
          margin-bottom: 10px;
          color: #59447f;
        }

        .saved-packing-header p {
          color: #887ba3;
        }

        .saved-packing-list {
          max-width: 850px;
          margin: 0 auto 20px;
          padding: 25px;
          background: white;
          border-radius: 20px;
          box-shadow: 0 8px 25px rgba(100, 75, 145, 0.08);
        }

        .saved-packing-list h2 {
          color: #59447f;
          margin: 0 0 8px;
          font-size: 22px;
        }

        .saved-packing-meta {
          color: #8c819e;
          font-size: 14px;
          margin-bottom: 18px;
        }

        .saved-packing-progress {
          height: 9px;
          background: #eee9f8;
          border-radius: 20px;
          overflow: hidden;
          margin: 12px 0 8px;
        }

        .saved-packing-progress div {
          height: 100%;
          background: #a88bd5;
          border-radius: 20px;
          transition: width 0.3s;
        }

        .saved-packing-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 18px;
        }

        .saved-packing-actions button {
          border: none;
          padding: 10px 17px;
          border-radius: 10px;
          cursor: pointer;
          font-weight: 600;
        }

        .saved-open {
          background: #e9e0fa;
          color: #634b91;
        }

        .saved-edit {
          background: #8b75cf;
          color: white;
        }

        .saved-download {
          background: #f0edf8;
          color: #66547f;
        }

        .saved-delete {
          background: #fff0f1;
          color: #bb6470;
        }

        .saved-packing-category {
          margin-top: 25px;
          border-top: 1px solid #eee9f5;
          padding-top: 15px;
        }

        .saved-packing-category h3 {
          color: #725a9b;
          margin-bottom: 12px;
        }

        .saved-packing-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 10px 5px;
          border-bottom: 1px solid #f4f0f8;
          color: #625875;
        }

        .saved-packing-item input {
          accent-color: #9272c4;
          margin-top: 4px;
        }

        .saved-packing-item small {
          display: block;
          color: #9a90a8;
          margin-top: 4px;
        }

        .saved-packing-empty {
          text-align: center;
          padding: 55px 20px;
          background: white;
          border-radius: 20px;
          max-width: 700px;
          margin: auto;
        }

        .saved-packing-empty h2 {
          color: #725a9b;
        }

        .saved-packing-message {
          text-align: center;
          color: #8c819e;
          padding: 25px;
        }

        .edit-panel {
          margin-top: 25px;
          padding: 22px;
          background: #faf8ff;
          border: 1px solid #e9e0f7;
          border-radius: 16px;
        }

        .edit-panel h3 {
          color: #725a9b;
          margin-bottom: 18px;
        }

        .edit-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin-bottom: 15px;
        }

        .edit-field label {
          color: #65547e;
          font-size: 13px;
          font-weight: 700;
        }

        .edit-field input,
        .edit-field select {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 13px;
          border: 1px solid #ded5ee;
          border-radius: 10px;
          background: white;
          color: #40345d;
          font: inherit;
          outline: none;
        }

        .edit-field input:focus,
        .edit-field select:focus {
          border-color: #9272c4;
          box-shadow: 0 0 0 3px rgba(146, 114, 196, 0.12);
        }

        .edit-category {
          margin-top: 22px;
          padding: 18px;
          background: white;
          border: 1px solid #eee8f7;
          border-radius: 13px;
        }

        .edit-category-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 15px;
        }

        .edit-category-heading h4 {
          margin: 0;
          color: #725a9b;
        }

        .edit-item {
          padding: 14px;
          margin-top: 12px;
          background: #faf9fd;
          border-radius: 12px;
          border: 1px solid #eee9f5;
        }

        .edit-item-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          color: #725a9b;
          font-weight: 700;
          font-size: 13px;
        }

        .edit-remove {
          border: none;
          background: #fff0f1;
          color: #bb6470;
          border-radius: 8px;
          padding: 7px 11px;
          cursor: pointer;
          font-weight: 600;
        }

        .edit-add {
          border: 1px dashed #b5a1d8;
          background: #f5f0ff;
          color: #7256a8;
          padding: 10px 14px;
          border-radius: 9px;
          cursor: pointer;
          font-weight: 600;
          margin-top: 12px;
        }

        .edit-add-category {
          width: 100%;
          margin-top: 18px;
          padding: 13px;
        }

        .edit-save {
          background: #8b75cf;
          color: white;
        }

        .edit-cancel {
          background: #eee9f5;
          color: #65547e;
        }

        .edit-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 22px;
        }

        .edit-actions button {
          border: none;
          padding: 12px 20px;
          border-radius: 10px;
          cursor: pointer;
          font-weight: 700;
        }

        .edit-actions button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 600px) {
          .saved-packing-page {
            padding: 22px 5%;
          }

          .saved-packing-header h1 {
            font-size: 27px;
          }

          .saved-packing-list {
            padding: 18px;
          }

          .edit-category {
            padding: 13px;
          }
        }
      `}</style>

      <button className="saved-packing-back" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="saved-packing-header">
        <h1>♡ My Packing Lists</h1>
        <p>Your travel essentials, saved in one beautiful place.</p>
      </div>

      {loading && (
        <div className="saved-packing-message">
          Loading your saved packing lists...
        </div>
      )}

      {error && (
        <div className="saved-packing-message">
          {error}
        </div>
      )}

      {!loading && !error && lists.length === 0 && (
        <div className="saved-packing-empty">
          <h2>✈ No packing lists yet</h2>
          <p>
            Your saved packing checklists will appear here.
            Create your first checklist to get started!
          </p>
        </div>
      )}

      {!loading && lists.map((list) => {
        const progress = getProgress(list);
        const isExpanded = expandedId === list.id;
        const isEditing = editingId === list.id;

        return (
          <div className="saved-packing-list" key={list.id}>
            <h2>✈ {list.destination}, {list.country}</h2>

            <div className="saved-packing-meta">
              {list.duration} days · {list.season} ·{" "}
              {new Date(list.created_at).toLocaleDateString()}
            </div>

            <div>
              {progress.checked} of {progress.total} items packed
              ({progress.percentage}%)
            </div>

            <div className="saved-packing-progress">
              <div style={{ width: `${progress.percentage}%` }} />
            </div>

            <div className="saved-packing-actions">
              <button
                className="saved-open"
                onClick={() => {
                  setExpandedId(isExpanded ? null : list.id);
                  if (isEditing) cancelEditing();
                }}
              >
                {isExpanded ? "Close Checklist" : "Open Checklist"}
              </button>

              {!isEditing && (
                <button
                  className="saved-edit"
                  onClick={() => startEditing(list)}
                >
                  ✎ Edit Packing List
                </button>
              )}

              <button
                className="saved-download"
                onClick={() => downloadList(list)}
              >
                ↓ Download TXT
              </button>

              <button
                className="saved-download"
                onClick={() => downloadPDF(list)}
              >
                ↓ Download PDF
              </button>

              <button
                className="saved-delete"
                onClick={() => deleteList(list.id)}
              >
                Delete
              </button>
            </div>

            {isEditing && editDraft && (
              <div className="edit-panel">
                <h3>✎ Edit Your Packing List</h3>

                <div className="edit-field">
                  <label>Destination</label>
                  <input
                    value={editDraft.destination}
                    onChange={(e) =>
                      updateField("destination", e.target.value)
                    }
                  />
                </div>

                <div className="edit-field">
                  <label>Country</label>
                  <input
                    value={editDraft.country}
                    onChange={(e) =>
                      updateField("country", e.target.value)
                    }
                  />
                </div>

                <div className="edit-field">
                  <label>Duration (days)</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={editDraft.duration}
                    onChange={(e) =>
                      updateField("duration", e.target.value)
                    }
                  />
                </div>

                <div className="edit-field">
                  <label>Season</label>
                  <input
                    value={editDraft.season}
                    onChange={(e) =>
                      updateField("season", e.target.value)
                    }
                  />
                </div>

                <h3>Categories and Items</h3>

                {editDraft.categories.map((category, categoryIndex) => (
                  <div className="edit-category" key={categoryIndex}>
                    <div className="edit-category-heading">
                      <h4>Category {categoryIndex + 1}</h4>

                      <button
                        className="edit-remove"
                        onClick={() => removeCategory(categoryIndex)}
                        disabled={updating}
                      >
                        Remove Category
                      </button>
                    </div>

                    <div className="edit-field">
                      <label>Category Name</label>
                      <input
                        value={category.name}
                        onChange={(e) =>
                          updateCategory(categoryIndex, e.target.value)
                        }
                      />
                    </div>

                    {category.items.map((item, itemIndex) => (
                      <div className="edit-item" key={itemIndex}>
                        <div className="edit-item-top">
                          <span>Item {itemIndex + 1}</span>

                          <button
                            className="edit-remove"
                            onClick={() =>
                              removeItem(categoryIndex, itemIndex)
                            }
                            disabled={updating}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="edit-field">
                          <label>Item Name</label>
                          <input
                            value={item.name}
                            onChange={(e) =>
                              updateItem(
                                categoryIndex,
                                itemIndex,
                                "name",
                                e.target.value
                              )
                            }
                          />
                        </div>

                        <div className="edit-field">
                          <label>Quantity</label>
                          <input
                            value={item.quantity ?? ""}
                            onChange={(e) =>
                              updateItem(
                                categoryIndex,
                                itemIndex,
                                "quantity",
                                e.target.value
                              )
                            }
                          />
                        </div>

                        <div className="edit-field">
                          <label>Description</label>
                          <input
                            value={item.reason ?? ""}
                            onChange={(e) =>
                              updateItem(
                                categoryIndex,
                                itemIndex,
                                "reason",
                                e.target.value
                              )
                            }
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      className="edit-add"
                      onClick={() => addItem(categoryIndex)}
                      disabled={updating}
                    >
                      + Add Item
                    </button>
                  </div>
                ))}

                <button
                  className="edit-add edit-add-category"
                  onClick={addCategory}
                  disabled={updating}
                >
                  + Add New Category
                </button>

                <div className="edit-actions">
                  <button
                    className="edit-save"
                    onClick={saveChanges}
                    disabled={updating}
                  >
                    {updating ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    className="edit-cancel"
                    onClick={cancelEditing}
                    disabled={updating}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {isExpanded && !isEditing && (
              <div>
                {(list.categories || []).map((category, categoryIndex) => (
                  <div
                    className="saved-packing-category"
                    key={`${category.name}-${categoryIndex}`}
                  >
                    <h3>{category.name}</h3>

                    {(category.items || []).map((item, index) => {
                      const itemId = getItemId(category, item, index);
                      const checked = (list.checked_items || []).includes(itemId);

                      return (
                        <label
                          className="saved-packing-item"
                          key={itemId}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={updating}
                            onChange={() => toggleItem(list, itemId)}
                          />

                          <span>
                            {item.name}
                            {item.quantity && (
                              <small>Quantity: {item.quantity}</small>
                            )}
                            {item.reason && <small>{item.reason}</small>}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default SavedPackingLists;
