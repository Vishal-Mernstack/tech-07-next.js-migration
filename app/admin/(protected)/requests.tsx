import Link from "next/link";
import { enquiryStatuses, repairStatuses } from "@/lib/content";
import { escapeRegex, queryValue, type Query } from "@/lib/catalogue";
import { collection } from "@/lib/db";
import { call, whatsapp } from "@/lib/links";

import { ActionForm } from "@/lib/form-ui";
import { Pagination } from "@/lib/filters";
import { updateEnquiry, updateRepair } from "../actions";

const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const format = (value: Date) => dateTime.format(value);
const pageSize = 20;
const pageInfo = (total: number, query: Query) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return {
    page: Math.max(1, Math.min(pages, Math.floor(Number(queryValue(query, "page"))) || 1)),
    pages,
  };
};
function RequestFilters({
  path,
  query,
  statuses,
}: {
  path: string;
  query: Query;
  statuses: readonly string[];
}) {
  return (
    <form className="request-filters" action={path}>
      <label>
        Search
        <input
          type="search"
          name="q"
          defaultValue={queryValue(query, "q")}
          placeholder="Name, phone or reference"
        />
      </label>
      <label>
        Status
        <select name="status" defaultValue={queryValue(query, "status")}>
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="button small">
        Filter
      </button>
      <Link className="text-link" href={path}>
        Clear
      </Link>
    </form>
  );
}
function CustomerLinks({ phone, email }: { phone: string; email: string }) {
  return (
    <div className="button-row">
      <a className="text-link" href={call(phone)}>
        Call {phone}
      </a>
      <a
        className="text-link"
        href={whatsapp(phone, "Hello, this is TECH 07 following up on your request.")}
      >
        WhatsApp
      </a>
      {email && (
        <a className="text-link" href={"mailto:" + email}>
          {email}
        </a>
      )}
    </div>
  );
}
export async function Repairs({ query }: { query: Query }) {
  const path = "/admin/repairs";
  const q = queryValue(query, "q");
  const wanted = repairStatuses.find((status) => status === queryValue(query, "status"));
  const expression = new RegExp(escapeRegex(q), "i");
  const filter = {
    ...(wanted && { status: wanted }),
    ...(q && {
      $or: [
        { name: expression },
        { phone: expression },
        { model: expression },
        { reference: expression },
      ],
    }),
  };
  const rows = await collection("repairs");
  const { page, pages } = pageInfo(await rows.countDocuments(filter), query);
  const records = await rows
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  return (
    <>
      <h1>Repairs</h1>
      <RequestFilters path={path} query={query} statuses={repairStatuses} />
      {records.length ? (
        records.map((item) => {
          const attachment =
            item.attachment && "/admin/repairs/" + item._id.toHexString() + "/image";
          return (
            <details className="admin-panel request-card" key={item.reference}>
              <summary>
                <span>
                  <strong>{item.name}</strong> · {item.brand} {item.model}
                </span>
                <span className="status">{item.status}</span>
                <small>{format(item.createdAt)}</small>
              </summary>
              <div className="request-detail">
                <p className="muted">{item.reference}</p>
                <CustomerLinks phone={item.phone} email={item.email} />
                <dl className="specs">
                  <div>
                    <dt>Device</dt>
                    <dd>{item.device}</dd>
                  </div>
                  <div>
                    <dt>Service</dt>
                    <dd>{item.service || "To be confirmed"}</dd>
                  </div>
                  <div>
                    <dt>Preferred date</dt>
                    <dd>{item.date}</dd>
                  </div>
                  <div>
                    <dt>Contact method</dt>
                    <dd>{item.contactMethod}</dd>
                  </div>
                  {item.completedAt && (
                    <div>
                      <dt>Recorded completion</dt>
                      <dd>{format(item.completedAt)}</dd>
                    </div>
                  )}
                </dl>
                <p className="prose">{item.message}</p>
                {attachment ? (
                  <a className="text-link" href={attachment} target="_blank" rel="noreferrer">
                    Open private device photo
                  </a>
                ) : null}
                <h2>Update repair</h2>
                <ActionForm
                  action={updateRepair.bind(null, item._id.toHexString())}
                  label="Save repair"
                >
                  <input type="hidden" name="revision" value={item.updatedAt.toISOString()} />
                  <label>
                    Status
                    <select name="status" defaultValue={item.status}>
                      {repairStatuses.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Estimated charge (₹)
                    <input
                      type="number"
                      name="estimate"
                      min="0"
                      step=".01"
                      defaultValue={item.estimate ?? ""}
                    />
                  </label>
                  <label className="full">
                    Add private note
                    <textarea
                      key={item.updatedAt.toISOString()}
                      name="note"
                      maxLength={2000}
                      rows={3}
                    />
                  </label>
                </ActionForm>
                <h2>Status history</h2>
                <ul>
                  {[...item.history].reverse().map((entry, i) => (
                    <li key={i}>
                      {entry.status} · {format(entry.at)} · {entry.actor}
                    </li>
                  ))}
                </ul>
                <h2>Private notes</h2>
                {item.notes.length ? (
                  <ul>
                    {[...item.notes].reverse().map((note, i) => (
                      <li key={i}>
                        <strong>
                          {note.actor} · {format(note.at)}
                        </strong>
                        <p className="prose">{note.text}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No internal notes.</p>
                )}
              </div>
            </details>
          );
        })
      ) : (
        <p className="empty">No matching repair requests.</p>
      )}
      <Pagination path={path} query={query} page={page} pages={pages} />
    </>
  );
}
export async function Enquiries({ query }: { query: Query }) {
  const path = "/admin/enquiries";
  const q = queryValue(query, "q");
  const wanted = enquiryStatuses.find((status) => status === queryValue(query, "status"));
  const expression = new RegExp(escapeRegex(q), "i");
  const filter = {
    ...(wanted && { status: wanted }),
    ...(q && { $or: [{ name: expression }, { phone: expression }, { email: expression }] }),
  };
  const rows = await collection("enquiries");
  const { page, pages } = pageInfo(await rows.countDocuments(filter), query);
  const records = await rows
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  return (
    <>
      <h1>Enquiries</h1>
      <RequestFilters path={path} query={query} statuses={enquiryStatuses} />
      {records.length ? (
        records.map((item) => (
          <details className="admin-panel request-card" key={item._id.toHexString()}>
            <summary>
              <strong>{item.name}</strong>
              <span className="status">{item.status}</span>
              <small>{format(item.createdAt)}</small>
            </summary>
            <div className="request-detail">
              <CustomerLinks phone={item.phone} email={item.email} />
              <p className="prose">{item.message}</p>
              <ActionForm
                action={updateEnquiry.bind(null, item._id.toHexString())}
                label="Save enquiry"
              >
                <label>
                  Status
                  <select name="status" defaultValue={item.status}>
                    {enquiryStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>
              </ActionForm>
            </div>
          </details>
        ))
      ) : (
        <p className="empty">No matching enquiries.</p>
      )}
      <Pagination path={path} query={query} page={page} pages={pages} />
    </>
  );
}
export async function Activity({ query }: { query: Query }) {
  const rows = await collection("audit");
  const { page, pages } = pageInfo(await rows.countDocuments(), query);
  const events = await rows
    .find()
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  return (
    <>
      <h1>Activity</h1>
      {events.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Operation</th>
                <th>Administrator</th>
                <th>Record</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event._id.toHexString()}>
                  <th scope="row">{event.action}</th>
                  <td>{event.actor}</td>
                  <td>{event.target}</td>
                  <td>{format(event.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No administrative activity recorded.</p>
      )}
      <Pagination path="/admin/activity" query={query} page={page} pages={pages} />
    </>
  );
}
