import { promises as fs } from "fs";
import path from "path";

export async function POST(request) {
  try {
    const booking = await request.json();
    const dataPath = path.join(process.cwd(), "data", "data.json");
    const data = JSON.parse(await fs.readFile(dataPath, "utf8"));
    const bookings = Array.isArray(data.bookings) ? data.bookings : [];
    const existingIndex = bookings.findIndex((item) => item.id === booking.id);

    if (existingIndex >= 0) {
      bookings[existingIndex] = booking;
    } else {
      bookings.unshift(booking);
    }

    data.bookings = bookings;
    await fs.writeFile(dataPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    return Response.json({ ok: true, booking });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unable to save booking data." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { id } = await request.json();
    if (!id) {
      return Response.json({ ok: false, error: "Booking ID is required." }, { status: 400 });
    }

    const dataPath = path.join(process.cwd(), "data", "data.json");
    const data = JSON.parse(await fs.readFile(dataPath, "utf8"));
    const bookings = Array.isArray(data.bookings) ? data.bookings : [];
    data.bookings = bookings.filter((booking) => booking.id !== id);
    await fs.writeFile(dataPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    return Response.json({ ok: true, id });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Unable to delete booking." },
      { status: 500 }
    );
  }
}
