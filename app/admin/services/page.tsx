"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, X, Scissors } from "lucide-react";
import { getServices, saveService } from "../../../lib/store";
import AdminShell from "../adminShell";
import styles from "./services.module.css";

type Service = {
  id: string;
  name: string;
  category: string;
  price: number;
  durationMin: number;
  description?: string;
  active: boolean;
  image?: string;
};

const categories = ["all", "hair", "skin", "beard"];

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState<Service | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    function loadServices() {
      setServices(getServices());
    }

    loadServices();
    window.addEventListener("storage", loadServices);
    window.addEventListener("focus", loadServices);

    return () => {
      window.removeEventListener("storage", loadServices);
      window.removeEventListener("focus", loadServices);
    };
  }, []);

  const visibleServices = services.filter(
    (service) => category === "all" || service.category === category
  );

  function addService() {
    setError("");
    setEditing({
      id: "",
      name: "",
      category: "hair",
      price: 0,
      durationMin: 30,
      description: "",
      active: true,
    });
  }

  function toggleVisible(service: Service) {
    try {
      saveService({ ...service, active: !service.active });
      setServices(getServices());
      setError("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to update service.");
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;

    if (!editing.name.trim()) {
      setError("Enter a service name.");
      return;
    }

    try {
      saveService({ ...editing, name: editing.name.trim() });
      setServices(getServices());
      setEditing(null);
      setError("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save service.");
    }
  }
        function selectImage(file?: File) {
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select an image.");
            return;
        }

        if (file.size > 500 * 1024) {
            setError("Please select an image smaller than 500 KB.");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
            const image = reader.result;

            setEditing((current) =>
                current ? { ...current, image } : current
            );

            setError("");
            }
        };

  reader.readAsDataURL(file);
}

  return (
    <AdminShell>
      <div className={styles.page}>
        <header className={styles.header}>
          <div>
            <h1>Manage Services</h1>
          </div>

          <button className={styles.addButton} onClick={addService}>
            <Plus size={18} /> Add service
          </button>
        </header>

        <div className={styles.tabs} aria-label="Service categories">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              className={category === item ? styles.activeTab : styles.tab}
              onClick={() => setCategory(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>

        {error && <p role="alert" className={styles.error}>{error}</p>}

        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Visible</th>
                <th><span className={styles.srOnly}>Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleServices.map((service) => (
                <tr key={service.id}>
                  <td>
                    <div className={styles.serviceName}>
                      <span className={styles.icon}>
                        <span className={styles.icon}>
                        <Scissors />
                        </span>
                      </span>
                      <strong>{service.name}</strong>
                    </div>
                  </td>
                  <td className={styles.category}>{service.category}</td>
                  <td>{service.durationMin} min</td>
                  <td><strong>₹{service.price}</strong></td>
                  <td>
                    <input
                      className={styles.switch}
                      type="checkbox"
                      aria-label={`Show ${service.name} to customers`}
                      checked={service.active}
                      onChange={() => toggleVisible(service)}
                    />
                  </td>
                  <td>
                    <button
                      className={styles.editButton}
                      onClick={() => {
                        setError("");
                        setEditing({ ...service });
                      }}
                    >
                      <Pencil size={15} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {visibleServices.length === 0 && (
            <p className={styles.empty}>No services in this category.</p>
          )}
        </div>

        {editing && (
          <div className={styles.overlay}>
            <section
              className={styles.modal}
              role="dialog"
              aria-modal="true"
              aria-label={editing.id ? "Edit service" : "Add service"}
            >
              <header className={styles.modalHeader}>
                <h2>{editing.id ? "Edit service" : "Add service"}</h2>
                <button
                  className={styles.editButton}
                  onClick={() => setEditing(null)}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </header>

              <form className={styles.form} onSubmit={handleSave}>
                <label>
                    Service image
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => selectImage(event.target.files?.[0])}
                    />
                    </label>

                    {editing.image && (
                   <img
                    className={styles.serviceImage}
                    src={editing.image || "/FullLogo1.png"}
                    alt=""
                    />
                     )}
                <label>
                  Service name
                  <input
                    required
                    value={editing.name}
                    onChange={(event) =>
                      setEditing({ ...editing, name: event.target.value })
                    }
                  />
                </label>

                <label>
                  Category
                  <select
                    value={editing.category}
                    onChange={(event) =>
                      setEditing({ ...editing, category: event.target.value })
                    }
                  >
                    <option value="hair">Hair</option>
                    <option value="skin">Skin</option>
                    <option value="beard">Beard</option>
                  </select>
                </label>

                <label>
                  Price in ₹
                  <input
                    type="number"
                    min="1"
                    required
                    value={editing.price || ""}
                    onChange={(event) =>
                      setEditing({ ...editing, price: Number(event.target.value) })
                    }
                  />
                </label>

                <label>
                  Duration in minutes
                  <input
                    type="number"
                    min="30"
                    step="30"
                    required
                    value={editing.durationMin}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        durationMin: Number(event.target.value),
                      })
                    }
                  />
                </label>

                <button className={styles.addButton} type="submit">
                  Save service
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </AdminShell>
  );
}