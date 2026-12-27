# API and Data Sources Review

**User:** Anonymous  
**Created:** 12/26/2026 15:59:38  
**Updated:** 12/27/2026 15:30:08  
**Exported:** 12/27/2026 15:32:53  
**Link:** [https://chatgpt.com/c/6b2f9712-1c2c-83ee-afdb-9fb9c4b85191](https://chatgpt.com/c/6b2f9712-1c2c-83ee-afdb-9fb9c4b85191)  

## Prompt:
26/12/2026, 16:00:08

ok this is the task can you break down what APIs/data sources we have to fetch teh details required? Any limitations like API limits and stuff?

## The task: build a CIN checker

Every Indian company has a 21-character Corporate Identity Number (CIN), for example L17110MH1973PLC019786. Every LLP has an LLPIN, for example AAA-1234. Build a web page where someone pastes a list of CINs and LLPINs, one per line, and gets back what each one means:

- Valid or not (and if not, exactly what is wrong)
- Company or LLP
- Listed or unlisted
- State
- Year of incorporation
- Company type (public, private, one-person company, government company, …)

Research the CIN format yourself. Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).

**Design counts as much as the code.** Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:

- How clear and pleasant it is to use, the first time, with no instructions
- Layout, typography, spacing and colour
- How it looks and works on a phone as well as on a laptop
- What it shows when the input is empty, wrong, or very long

## What to send

1. **Live link to the page.** It must open for anyone, without signing in.
2. **Code repository.** A public GitHub link, with all your code pushed.
3. **Your full AI chats.** Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, **and also save each chat as a Markdown file (.md)** in a folder named **ai-chats** in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
4. **A video where you show us your project,** as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.

**Without the AI chats and the video, the project is not reviewed.**

## Response:
26/12/2026, 16:00:16 · gpt-6

> **Clarifying API costs**
>
> I’m confirming the identifier format and pricing: the documented value includes a hyphen, making eight characters as written. Live lookups cost ₹5 each, while sandbox testing uses fixed samples. I’ll recommend backend key protection, deduplication, and budgeting ₹500 for 100 lookups.
>
> **Clarified API costs**
>
> 
>
> **Searched 14 websites**
>
> 
>
> Worked for 24s

The most important architectural decision here is to **separate CIN/LLPIN format validation from actual company-data verification**\.

You can validate whether a CIN or LLPIN is structurally correct without any external API. However, verifying whether the company actually exists, retrieving its registered state, incorporation date, and confirming its company classification requires authoritative registry data.

For this project, I'd build a hybrid system\:

1. **Local validation engine\:** Validates the identifier and explains exactly which part is incorrect.
2. **Registry data layer\:** Retrieves actual company/LLP information from MCA or a reliable MCA-data provider.
3. **Enrichment layer\:** Converts registry codes into human-readable information.
4. **Batch processing layer\:** Handles multiple identifiers efficiently, including duplicates, invalid inputs and API failures.

Let's break down the data requirements.

## 1\. Understand the identifiers first

### CIN structure

A CIN (Corporate Identity Number) is 21 characters long.

Example\:

`L17110MH1973PLC019786`

## CIN anatomy

Character positions: 1 &#124; 2-6 &#124; 7-8 &#124; 9-12 &#124; 13-15 &#124; 16-21

Some important company-type codes\:

| Code | Meaning |
|--------|--------|
| PLC | Public limited company |
| PTC | Private limited company |
| OPC | One Person Company |
| GOI | Government of India-owned company |
| SGC | State Government Company |
| NPL | Not-for-profit company / Section 8 |
| FLC | Financial lease company |
| FTC | Foreign company |

Don't assume that every possible company type is covered by this short list. Maintain a lookup table and validate against the MCA's actual classification conventions.

### LLPIN structure

An LLPIN (Limited Liability Partnership Identification Number) is a seven-character identifier.

Example: `AAA1234`

- First three characters: alphabetic identifier.
- Last four characters: numeric registration sequence.

The hyphen in `AAA-1234` is a display convention, not an additional character.

Unlike CIN, LLPIN does not encode the state, incorporation year, listing status or company type. Those details must come from the registry.

## 2\. Where do we fetch the actual data?

There are three realistic sources, with different trade-offs.

### Source A: MCA21 - official government registry

**Ministry of Corporate Affairs** (Authoritative)

MCA is the primary source of truth for company and LLP master data.

Its official portal provides a service called **View Company or LLP Master Data**\.

You can look up an entity using\:

- CIN
- LLPIN
- Company or LLP name

The data can include\:

- Company/LLP name
- Registration date
- Company class and category
- Company status
- Registered state
- ROC
- Listing status
- Authorised and paid-up capital

**The catch\:** MCA does not expose a documented, publicly available REST API for general third-party CIN lookups. Its normal master-data interface is designed for human interaction, and can involve CAPTCHA and other access restrictions.

I would not build your frontend around scraping MCA's website. It is fragile, and you could run into access and compliance issues. \[[MCA21 Application](https://www.mca.gov.in/Ministry/pdf/MCAV2Release2_Help.pdf?utm_source=chatgpt.com#page=24); [CDM MCA \| Corporate Data Management Portal](https://mcacdm.nic.in/company-master-details?utm_source=chatgpt.com); [MCA Company Master Data, Explained Field by Field](https://qorpiq.com/learn/mca-company-master-data-explained?utm_source=chatgpt.com)\]

### Source B: data.gov.in - official bulk dataset

**Company Master Data** (Government dataset)

This is particularly interesting for your assignment.

The Ministry of Corporate Affairs publishes a Company Master Data dataset through the Open Government Data platform.

It contains fields such as\:

| Field | What you use it for |
|--------|--------|
| CIN | Identifier matching |
| Company Name | Display name |
| Company Status | Active/inactive status |
| Company Class | Public/private |
| Company Category | Company classification |
| Date of Registration | Incorporation year |
| Registered State | State |
| Listing Status | Listed/unlisted |
| ROC | Registrar |
| NIC Code | Industry classification |

The dataset has a downloadable bulk extract and a catalog API.

**Advantages\:**

- Official government-published data.
- No per-lookup API charge for the published dataset.
- You can download it once and build your own lookup index.
- No external API call for every user lookup.

**Limitations\:**

- It is a periodically published dataset, not a guaranteed real-time feed.
- You must check the dataset's publication/update date.
- You need to handle dataset parsing, normalization and storage.
- You must separately establish LLP data availability and coverage.

The catalog currently shows an update dated 13 October 2026, but that does not guarantee every record is current as of today. \[[Company Master Data](https://data.gov.in/catalog/company-master-data?utm_source=chatgpt.com); [Company Master Data](https://delhi.data.gov.in/catalog/company-master-data?utm_source=chatgpt.com)\]

### Source C: FileSure API - potentially the best fit

**FileSure API documentation** (Directly relevant)

This is particularly important because the assignment explicitly mentions filesure.in.

I found an API endpoint documented on their site\:

**Company master data** (GET)

Endpoint

`GET /v1/companies/{cin}`

---

**Authentication**

`x-api-key: YOUR_SECRET_TOKEN`

**Supported identifiers**

- 21-character CIN
- 6-character FCIN
- 8-character LLPIN (according to the documentation)

**Response fields include**

- CIN / identifier
- Company name
- Company category
- Company class
- Date of incorporation
- LLP status
- Master data

The documentation also shows a sandbox CIN and an example Node.js integration.

This could eliminate a substantial amount of work because the API handles the registry-data retrieval for you. \[[MCA Data API for developers](https://www.filesure.in/api-platform?utm_source=chatgpt.com)\]

One important detail: the API documentation describes an eight-character LLPIN, whereas your assignment gives a seven-character example (`AAA-1234`\). Don't silently assume those are interchangeable. Verify the provider's actual identifier convention and response behavior before implementing LLP validation.

**My recommendation\:** Investigate FileSure's API first. It is the most directly relevant integration. If you can obtain a working API key and sufficient free credits, use it for registry verification. Keep local parsing independent so the application still explains malformed identifiers even when the API is unavailable.

## 3\. FileSure API: pricing, limits and caveats

I checked the API platform documentation and pricing details. Here is what matters for implementation.

| Operation | Published price |
|--------|--------|
| Company master-data lookup | ₹5/call |
| LLP master-data lookup | ₹5/call (read endpoint) |
| Director lookup | ₹5/call |
| Company freshness check | Free |
| Company update from MCA | ₹1/call |
| Company document/report unlock | ₹330 |

The API advertises free sandbox access and a prepaid wallet for live requests. Failed requests and sandbox calls are not charged. \[[MCA Data API for developers](https://www.filesure.in/api-platform?utm_source=chatgpt.com); [Pricing](https://www.filesure.in/pricing?utm_source=chatgpt.com)\]

### What does that mean for our batch checker?

Assuming one successful master-data call per unique identifier\:

| Batch size | Estimated cost |
|--------|--------|
| 10 | ₹50 |
| 50 | ₹250 |
| 100 | ₹500 |
| 500 | ₹2,500 |
| 1,000 | ₹5,000 |

These estimates exclude GST and assume every lookup succeeds.

**Try the API cost calculator**

# ₹

Estimated cost for  successful lookups

> **Slider**
>
> Current value unavailable.
>
> **Range:** 1 to 1000
>
> **Step:** 1

1 lookup 1,000 lookups

Assumes ₹5 per unique identifier. Actual billing depends on successful API calls.

### API rate limits

One important distinction\:

- **Pricing limits\:** Documented.
- **Request rate limits\:** I couldn't find a published requests-per-second or requests-per-minute limit.
- **Concurrency limits\:** Not specified in the documentation I checked.
- **Wallet limits\:** Live calls stop working when the prepaid wallet reaches zero; requests return HTTP 402.
- **Sandbox limitations\:** The test key works against a fixed set of sample identifiers, not arbitrary real companies.

The platform provides usage and error monitoring, but you should ask FileSure about rate limits before implementing aggressive parallel requests. \[[MCA Data API for developers](https://www.filesure.in/api-platform?utm_source=chatgpt.com)\]

Useful links\:

- [API reference](https://api.filesure.in/portal/docs?utm_source=chatgpt.com)
- [Developer dashboard](https://api.filesure.in/portal/dashboard?utm_source=chatgpt.com)
- [API platform](https://www.filesure.in/api-platform?utm_source=chatgpt.com)
- [Pricing](https://www.filesure.in/pricing?utm_source=chatgpt.com)

### Important licensing caveat

FileSure's website explicitly says its data cannot be sold, licensed, rented or redistributed without its permission.

Since this assignment involves displaying retrieved registry information on a publicly accessible website, **ask FileSure whether your intended use is permitted**\. API access does not automatically grant redistribution rights. \[[MCA Data API for developers](https://www.filesure.in/api-platform?utm_source=chatgpt.com)\]

Also, don't put your API key in frontend JavaScript. Anyone can inspect the deployed site and extract it.

---

## 4\. Exact data mapping: what comes from where?

This is how I'd implement the actual requirements.

| Requirement | Source | Processing |
|--------|--------|--------|
| Valid/invalid format | Local | Regex + positional validation |
| Actually registered? | FileSure / MCA | Registry lookup |
| Company or LLP | Local + registry | Identifier type + returned record |
| Listed/unlisted | CIN + registry | L/U prefix, cross-check record |
| State | CIN + registry | State code lookup, cross-check |
| Incorporation year | CIN + registry | Extract year, cross-check date |
| Company type | Registry + CIN | Company class and category |

There are a few subtleties here.

**1\. Format-valid doesn't mean registry-valid.**

For example\:

`L17110MH1973PLC019786`

It may pass every structural check, but that doesn't prove MCA has a matching record.

Your UI should distinguish\:

- Invalid format
- Valid format, record found
- Valid format, no record found
- Could not verify (API error)

Never classify an API timeout as an invalid CIN.

**2\. Company type needs more than the three-character suffix.**

The suffix gives you an initial classification, but the actual master-data record has fields such as `classOfCompany` and `companyCategory`\.

Use the registry result as the primary classification.

**3\. Listed/unlisted needs careful treatment.**

The first CIN character is `L` or `U`, so decoding is straightforward. However, use the actual registry data as a cross-check where available.

**4\. State needs a lookup table.**

For example\:

| Code | State |
|--------|--------|
| MH | Maharashtra |
| DL | Delhi |
| KA | Karnataka |
| HR | Haryana |
| UP | Uttar Pradesh |
| TN | Tamil Nadu |
| TS | Telangana |
| WB | West Bengal |

Build the complete mapping for all valid state/UT codes rather than relying on these examples.

**5\. LLPs are different.**

An LLPIN does not encode these attributes in its characters. You must fetch them from the registry.

One correction worth highlighting: FileSure's coverage page actually demonstrates an LLPIN as `ADF-4098`\. That's seven alphanumeric characters plus the separator, or eight characters in the API input. This resolves the apparent discrepancy in its API documentation. \[[FileSure API](https://www.filesure.in/api-platform/data?utm_source=chatgpt.com); [MCA Data API for developers](https://www.filesure.in/api-platform?utm_source=chatgpt.com)\]

## 5\. How I'd architect the application

You don't need a complicated backend. A small serverless API is sufficient.

**React / Next.js frontend**

Paste CINs and LLPINs, display results, filters and export

**Backend API - Vercel Function**

Input normalization · validation · deduplication · rate control

**Local validation**

CIN / LLPIN parsers, state and classification dictionaries

**FileSure API**

Actual registry verification and master data

**Normalized results**

One consistent result structure for both companies and LLPs

### Suggested API design

You only need one primary endpoint\:

`POST /api/check`

Request\:

```json
{
  "identifiers": [
    "L17110MH1973PLC019786",
    "ADF-4098",
    "INVALID123"
  ]
}
```

Response\:

```json
{
  "results": [
    {
      "identifier": "L17110MH1973PLC019786",
      "entityType": "COMPANY",
      "formatValid": true,
      "registryVerified": true,
      "listed": true,
      "state": "Maharashtra",
      "incorporationYear": 1973,
      "companyType": "Public",
      "status": "Active",
      "errors": []
    },
    {
      "identifier": "INVALID123",
      "entityType": null,
      "formatValid": false,
      "registryVerified": false,
      "errors": [
        "Identifier does not match CIN or LLPIN format"
      ]
    }
  ]
}
```

The values above illustrate the response contract, not verified registry results.

### CIN validation

You can implement the structural check entirely locally\:

```js
const CIN_REGEX =
  /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
```

Then extract the fields\:

```js
function parseCIN(cin) {
  return {
    listingStatus: cin[0] === "L"
      ? "Listed"
      : "Unlisted",

    industryCode: cin.slice(1, 6),
    stateCode: cin.slice(6, 8),
    incorporationYear: Number(cin.slice(8, 12)),
    companyTypeCode: cin.slice(12, 15),
    registrationNumber: cin.slice(15, 21)
  };
}
```

Add semantic validation after the regex\:

- Is the state code recognized?
- Is the year plausible?
- Is the company type code recognized?
- Is the industry code meaningful?

Don't mistake a syntactically valid identifier for an existing registration.

### LLPIN validation

```js
const LLPIN_REGEX = /^[A-Z]{3}-?\d{4}$/;
```

Normalize the identifier to the registry's expected format before calling the API.

### Batch-processing optimizations

I'd implement these\:

1. Remove empty lines.
2. Normalize whitespace and uppercase identifiers.
3. Deduplicate identifiers before making API calls.
4. Locally reject malformed identifiers.
5. Make API calls with controlled concurrency (start with 3-5).
6. Cache successful responses during the session.
7. Preserve original input ordering in the final results.
8. Handle timeouts and API failures separately from invalid identifiers.

You should also impose a reasonable batch-size limit, perhaps 100 identifiers initially, to prevent accidental expensive requests.

---

## 6\. What can go wrong?

These are the edge cases I'd explicitly test because the target audience is CAs and lawyers.

| Scenario | Expected behaviour |
|--------|--------|
| Empty input | Helpful empty state |
| Extra spaces | Automatically trim |
| Lowercase identifiers | Normalize to uppercase |
| Duplicate identifiers | One API lookup, multiple displayed references |
| Incorrect CIN length | Explain expected 21 characters |
| Invalid state code | Explain invalid state segment |
| Invalid year | Highlight incorporation-year segment |
| Invalid company-type code | Explain unknown classification |
| Correct format, nonexistent record | Registry not found |
| Struck-off company | Show record and status, don't mark invalid |
| API timeout | Show verification unavailable |
| API authentication failure | Show service error |
| Very large input | Enforce batch limit and explain it |
| LLP without hyphen | Normalize and verify |
| Historical CIN | Allow registry identity resolution where supported |

One particularly important point: **a struck-off company is not an invalid CIN.** Its identifier can be perfectly legitimate even if the entity is no longer active.

---

## 7\. Technology and deployment choices

Given the relatively small scope, I wouldn't overengineer this.

| Component | Recommendation |
|--------|--------|
| Frontend | Next.js + TypeScript |
| Styling | Tailwind + shadcn/ui |
| Backend | Next.js API route |
| Registry API | FileSure |
| Hosting | Vercel |
| Storage | None initially |
| Caching | In-memory/session cache initially |
| Export | CSV download |

You could also use React + Vite with a separate serverless function.

**Important\:** GitHub Pages alone won't work for this architecture because it cannot securely execute a backend API call with your secret key.

Vercel's free hosting is a good fit, subject to its current usage limits.

## 8\. What I'd actually build for the assignment

I'd prioritize these features\:

**Core features**

1. Large multiline input with one identifier per line.
2. Automatic CIN/LLPIN detection.
3. Immediate local validation.
4. Registry verification through FileSure.
5. Results table with status, entity type, state, year and classification.
6. Filters for valid, invalid, unverified, company and LLP.
7. CSV export.

---

**Design details that will make it stand out**

- Clear distinction between format validation and registry verification.
- Color-coded validation statuses, with accessible text labels.
- Expandable rows showing how the CIN was decoded.
- Error explanations beside the incorrect segment.
- Loading progress for batch lookups.
- Summary statistics: total, verified, invalid, not found and pending.
- Responsive layout that becomes cards on mobile.

## 9\. My final recommendation on data sources

| Source | Role | Priority |
|--------|--------|--------|
| FileSure API | Actual CIN/LLPIN verification | 1 |
| Local parsing dictionaries | Decode CIN | 1 |
| MCA portal | Independent verification/reference | 2 |
| data.gov.in | Government bulk-data fallback | 3 |
| MCA CDM portal | Additional LLP/company dataset research | 3 |

Useful official references\:

- MCA Corporate Data Management portal - Company and LLP master data.
- Government Company Master Data dataset - Bulk data.
- MCA Master Data user documentation - Official lookup process.

---

## 10\. Before you start coding: three things to establish

1. Get a FileSure developer account and test key. Test both a known CIN and a known LLPIN, including the exact identifier formatting.
2. Confirm the API's rate limits and permission to display its returned data on a public project.
3. Verify that all required response fields are present for both companies and LLPs.

**One thing I would not do\:** spend hours building an MCA scraper. The combination of local parsing and a registry-data API is much more maintainable.

I'd start by implementing the parsing engine and a normalized response contract, then integrate the external API. That way, even if the API has problems, the core checker remains functional.

## Prompt:
26/12/2026, 16:04:26

give me a link to a MCA report i wanna see how it looks

## Response:
26/12/2026, 16:04:28 · gpt-6

> **Searched 14 websites**
>
> 
>
> Worked for a couple of seconds

Here are actual examples of MCA Company/LLP Master Data reports. These show almost exactly what your checker needs to decode.

**1\. MCA Company Master Data** (Best example)

[![How to check authenticity of LLP and Companies | KnowyourGST.com](https://images.openai.com/static-rsc-4/5ZOgI11l0y8o4zw-UfjU64htKWgR8OkS1kp1wTT8Quh9VqAXmjHzN2J7o26ItLfI_r93V-kZgjtU37OwPvDnXkAzNyxb5kG4t7n-RcQ92BVtqYvcfwph7uk5AVHFO3MAuaWv2U392DifKe8GzUP0y-Qzt7ilLZCgSR8McGnEU2c_jXezHQSa-ERzdqnOjlHc?purpose=fullsize)](https://www.knowyourgst.com/blog/how-to-check-authenticity-of-llp-and-companies-269/)

**Open sample MCA Master Data PDF**

Shows CIN, company class, category, incorporation date, state, listing status, capital and directors.

---

**2\. Another company master-data report**

Open sample MCA report PDF

---

**3\. Official MCA lookup portal**

[MCA Master Data V3](https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html?utm_source=chatgpt.com)

Search a company or LLP by its identification number.

**What I'd pay attention to\:** The MCA report is essentially a structured table, not a fancy PDF report. Your application can make this information considerably more readable with a clean summary card and expandable details.

## Prompt:
26/12/2026, 16:05:45

can we not get all the details just from the CIN number whya re we looking for an API

## Response:
26/12/2026, 16:05:46 · gpt-6

YES. And honestly, this is where we can simplify the project quite a bit.

**A CIN already encodes a significant amount of information.** We don't need an API to decode it. We only need an API if we want to verify that the CIN actually belongs to a registered company and retrieve information that isn't encoded in it.

Let's separate the two.

## 1\. Everything we can extract directly from CIN

Take this example\:

`L17110MH1973PLC019786`

| Position | Value | Information |
|--------|--------|--------|
| 1 | L | Listed |
| 2–6 | 17110 | Industry code |
| 7–8 | MH | Maharashtra |
| 9–12 | 1973 | Incorporation year |
| 13–15 | PLC | Public limited company |
| 16–21 | 019786 | Registration number |

We can extract all of these using string slicing. No API, database, or internet connection required.

### What about LLPIN?

`ADF-4098`

We can validate its structure, but it doesn't encode\:

- State
- Incorporation year
- Listing status
- LLP name

So LLP details require an external source.

## 2\. What can we and can't we determine?

| Requirement | CIN alone? | Explanation |
|--------|--------|--------|
| Valid format | (Yes) | Regex and semantic validation |
| Company or LLP | (Yes) | Identifier pattern |
| Listed/unlisted | (Yes) | First character |
| State | (Yes) | State code |
| Incorporation year | (Yes) | Four-digit segment |
| Company type | (Yes) | Three-character segment |
| Industry code | (Yes) | Five-digit segment |
| Actual company name | (No) | Requires registry |
| Current company status | (No) | Requires registry |
| Actual existence | (No) | Requires registry |
| Registered address | (No) | Requires registry |

## 3\. So what should we actually build?

I'd argue that for this assignment, we should initially build a **completely API-free CIN/LLPIN decoder**\.

Architecture\:

**User pastes identifiers**

**Identifier detection**

CIN or LLPIN

**CIN parser**

Decode all encoded fields

**LLPIN parser**

Validate structure

**Decoded results**

With precise validation errors

For LLPs, we can explicitly show\:

> Valid LLPIN format. Registry details are not encoded in the identifier.

This is much better than fabricating details.

## 4\. One important distinction

There are two meanings of "valid"\:

- **Structurally valid\:** The identifier follows the correct CIN/LLPIN format.
- **Registry verified\:** The identifier exists in MCA records.

We should show these as separate statuses rather than claiming a CIN is an existing company just because its regex matches.

**My recommendation\:** Build the decoder first, without FileSure. It makes the application free to operate, removes API rate limits, avoids exposing API credentials, and covers most of the requested CIN fields.

Then, if we have time, add optional MCA verification as a second layer.

## Prompt:
26/12/2026, 16:06:24

| Actual company name    | <br> | No | <br> | Requires registry |
| ---------------------- | ---- | -- | ---- | ----------------- |
| Current company status | <br> | No | <br> | Requires registry |
| Actual existence       | <br> | No | <br> | Requires registry |
| Registered address     | <br> | No | <br> | Requires registry |

but this is not asked in the task is it?

## Response:
26/12/2026, 16:06:25 · gpt-6

Exactly. **None of those four fields are explicitly required by the assignment.**

The task only asks for\:

1. Valid or not (and exactly what's wrong).
2. Company or LLP.
3. Listed or unlisted.
4. State.
5. Year of incorporation.
6. Company type.

All six can be extracted from the CIN itself, except that LLPIN doesn't encode the last four attributes.

### So here's the catch

| Requirement | CIN | LLPIN |
|--------|--------|--------|
| Format validation | Local | Local |
| Company or LLP | Local | Local |
| Listed/unlisted | Local | Not encoded |
| State | Local | Not encoded |
| Incorporation year | Local | Not encoded |
| Company type | Local | Not encoded |

**We don't need an API for CINs at all.**

For LLPINs, we can validate the format and explain that the remaining attributes aren't encoded. If we want to provide those details, we'd need registry data.

### My recommendation

Build the entire project without an external API initially.

One important UX distinction: show `Not encoded in LLPIN` rather than `Invalid` or `Unknown`\.

Also, distinguish structural validation from actual registry existence. The assignment doesn't explicitly require proving that an identifier is registered.

This keeps the project\:

- Free to operate.
- Fast, including large batches.
- Independent of third-party API limits.
- Easier to deploy on Vercel.

I'd rather spend the saved time making the validation precise and the UI genuinely excellent.

## Prompt:
26/12/2026, 17:45:07

lets take a sample CIN of a real company walk me thru the process of getting to the pdf with the details

## Response:
26/12/2026, 17:45:10 · gpt-6

> **Searched 12 websites**
>
> 
>
> Worked for a few seconds

Let's use **Reliance Industries Limited** as our example.

Its CIN is\:

RELIANCE INDUSTRIES LIMITED

# L17110MH1973PLC019786

(Listed) (Public company) (Maharashtra)

We'll use the MCA portal to retrieve its actual master data and see how to get the report.

## Step 1. Open the MCA portal

Go to the official [Ministry of Corporate Affairs website](https://www.mca.gov.in/?utm_source=chatgpt.com)\.

[![Image](https://images.openai.com/static-rsc-4/Ed-1LxeuQX4DFo4wSBS5Vc-Ls3U2gWwJ3H9clEnsmIW9j6lmY9paL4za5_3X1mL_zTvbPjqW8V4-AD6a0hnuPd16MnYtEddyzITDISy-Rp9KM9XgsTupRzuXqJxePe-l8Vda5jHzwbFA7YcrzaosygFKIKOeAYFTSvSoV9J2fPt_EA17jQdclGKjprIBUKlb?purpose=fullsize)](https://weedoo.in/blog/mca-company-master-data-how-to-access-use-it)

## Step 2. Navigate to Master Data

From the navigation\:

1. Click **MCA Services**\.
2. Find **Master Data**\.
3. Select **View Company/LLP Master Data**\.

The official MCA documentation describes this exact process. \[[MCA21 Application](https://www.mca.gov.in/Ministry/pdf/MCAV2Release2_Help.pdf?utm_source=chatgpt.com#page=24); [V3 Website](https://mca.gov.in/content/mca/global/en/help-faq/faqs/mca-website/v3-website.html?utm_source=chatgpt.com)\]

## Step 3. Enter the CIN

Enter\:

`L17110MH1973PLC019786`

[![How to check authenticity of LLP and Companies | KnowyourGST.com](https://images.openai.com/static-rsc-4/xujBOToGNihG1eT4uRtuD0FbkcwMUlQlEr7ueUPGRKI1k7eoh0UeK9Kf4fKk3zgMOeM1pWHJ-xiZGixoHvW3gGW6lyUtgL7rkzrKtQay3hu7iu0xIG5VK8im2sBqvLNd1A4xxz6BqsCVFhWXKxsfMefBwPQOWPHeqVYwHrbpvzvf-Chw39fexqTXbuejUVYB?purpose=fullsize)](https://www.knowyourgst.com/blog/how-to-check-authenticity-of-llp-and-companies-269/)

- Enter the CIN.
- Complete the CAPTCHA if prompted.
- Click Submit.

## Step 4. View the master data

MCA should display the company's master data record.

Look for\:

- Company name
- CIN
- ROC
- Registration date
- Company category and class
- Registered office address
- Listing status
- Company status
- Capital details

You can also inspect Signatory Details and Index of Charges.

## Step 5. Save it as PDF

Here's a small distinction: the master-data service displays a webpage; it doesn't necessarily generate a downloadable PDF report.

On your computer\:

- Windows/Linux: `Ctrl + P`
- Mac: `Cmd + P`
- Select **Save as PDF** as the destination.
- Save the report.

---

## Bonus: Here's an actual PDF for Reliance

I found an actual annual return filed by Reliance Industries, containing many of the details we're interested in.

**Reliance Industries - Annual Return 2020-21**

Official company-hosted PDF · 21 pages

(Real filed document)

Open the actual PDF

**Page 1 contains\:**

- CIN and company name
- Registered office address
- Date of incorporation
- Company type, category and subcategory
- Whether shares are listed

This is a filed MGT-7 annual return, not the MCA master-data printout. It's useful for seeing how the underlying information appears in an actual filing.

**One more distinction\:** If you want an actual filed PDF from MCA itself, use MCA Services → Document Related Services → View Public Documents. Search the CIN, select the filing category and year, add documents to your cart and download them through your workspace. This route can involve login and payment. \[[How to Download Company / LLP Documents from MCA Portal \| Learning Center](https://learn.cspratik.com/docs/technical-guide/mca-website/download-access-company-llp-documents-mca/?utm_source=chatgpt.com); [MCA V3: Download Company &amp; LLP Public Documents](https://www.bookmyca.in/startup-incorporation-and-compliance/compliance-forms/mca-portal-documents?utm_source=chatgpt.com)\]

**For our project, I'd focus on the Master Data page rather than downloading filed documents.** That's the registry record we would use to cross-check our decoder.

## Prompt:
26/12/2026, 17:47:00

**View Company/LLP Master Data**. no such option

## Response:
26/12/2026, 17:47:02 · gpt-6

You're right - the MCA interface has changed, and my earlier navigation instructions weren't specific enough. Sorry about that.

I checked MCA's current V3 website FAQ. The service still exists; it's listed among the frequently used services on the homepage. \[[V3 Website](https://mca.gov.in/content/mca/global/en/help-faq/faqs/mca-website/v3-website.html?utm_source=chatgpt.com)\]

### Try this route instead

1. Open the [MCA homepage](https://www.mca.gov.in/?utm_source=chatgpt.com)\.
2. Scroll down below the main banner.
3. Find the **Frequently Used Services** cards.
4. Use the left/right arrows to scroll through the cards.
5. Look for **View Company/LLP Master Data**\.

Alternatively, try navigating through **MCA Services → Master Data**\.

[![How to Check Annual Filing Status of a Company or LLP on MCA V3 | Learning Center - CS Pratik K Shah](https://images.openai.com/static-rsc-4/M56kUnqQ38WaFRK5439-bYVpIqs1zyIb3D-dn2SV6UzAwe9xpyW4ZhWEauG_D1ijCLAnsWLma6YQDlXfpKCpSvHZVVT3mqzJfi50By-Dyn0gLQoVzrDv7Vo11vYfEGCrzupXA-xJ6TkMXq3H4ucDnCrrcjfABfZmsGBLqz-oVtb9Gqx7NtDmobtmmJMW1YeZ?purpose=fullsize)](https://learn.cspratik.com/docs/technical-guide/mca-website/check-annual-filing-status/)

### Official instructions

MCA V3 website FAQ - Question 16

It explicitly confirms that the service is available from the homepage or MCA Services.

**One question\:** Are you seeing the MCA homepage with the new interface, or are you already inside the MCA Services page?

If you share a screenshot of what you're seeing, I can guide you click by click.

## Prompt:
26/12/2026, 17:48:06

i am on FO services check annual fillings requires login

## Response:
26/12/2026, 17:48:07 · gpt-6

> **Searched 10 websites**
>
> 
>
> Worked for a couple of seconds

Ah, you're in **FO Services → Check Annual Filings**\. That's the wrong service. It deals with filing/compliance information and isn't where we need to go.

You do **not** need to log in to view basic company master data.

### Let's navigate from where you are

1. Click **Home** in the top navigation.
2. Click **MCA Services**\.
3. Look for **Master Data** \(not FO Services).
4. Select **View Company/LLP Master Data**\.

Alternatively, go to the homepage and scroll down to **Frequently Used Services**\. MCA's own FAQ confirms that Master Data is one of those services and that unlocked service cards can be accessed without login. \[[V3 Website](https://mca.gov.in/content/mca/global/en/help-faq/faqs/mca-website/v3-website.html?utm_source=chatgpt.com)\]

**Official shortcut\:** [MCA homepage](https://www.mca.gov.in/?utm_source=chatgpt.com)\.

[![DIN Number Search by Name: Step-by-Step Guide](https://images.openai.com/static-rsc-4/DA4nP-VsnAGFwbYSOA6jBgOXVLU4-BaZkMCZCaVbFOakc7IzKUREjYgnw072S_cByAJI_GzBliGkD8xPu4MnMfqyiPqKX40AQ6dzLrLq8nmR8_1zJSElP3J-Zwz1O2tSacPmPsgeuHatAgLtFX7-OjQmVHkkYTDHHo2-2us3U39ntxkLKscNRR_G-_ou7dLP?purpose=fullsize)](https://www.registrationwala.com/knowledge-base/post/learning/din-number-search-by-name-step-by-step-process)

### If you still can't find it

Send me a screenshot of your current MCA Services menu. I'll direct you to the exact option rather than making you hunt through the portal again.

## Prompt:
27/12/2026, 14:25:04

LLPINs what can ew do about those

## Response:
27/12/2026, 14:25:06 · gpt-6

> **Searched 8 websites**
>
> 
>
> Worked for a couple of seconds

LLPINs are actually more interesting than CINs for this project because **none of the requested business details can be decoded from the LLPIN itself.** But we can still build a useful LLPIN checker without buying an API.

I found something useful on MCA: they have a dedicated **Find LLPIN** service, and an LLP Master Data dataset.

## 1\. What can we extract from an LLPIN?

Example: `ADF-4098`

| Requirement | LLPIN alone |
|--------|--------|
| Valid format | Yes |
| Company or LLP | Yes, from identifier type |
| Listed/unlisted | Not encoded |
| State | Not encoded |
| Incorporation year | Not encoded |
| Company type | Not applicable; it's an LLP |

An LLP is a separate legal entity type. We shouldn't classify it as a public or private limited company.

## 2\. MCA actually provides an LLPIN lookup service

(Official MCA service)

**Find LLPIN**

[![Corporate Identification Number (CIN)](https://images.openai.com/static-rsc-4/S9DRc0pDf29gfrqN-kTBfcXrFOjhPox2EpJjlrSKEdmnKYuGoirHW2PiLd40ctbq1ZfY24-fd4dJusjhLttm5-ccRTQKXiHUkfkFIuBoMSCXhqHWHlpzWWIEcZ-S8F3dnPQE4PjeC9VGX-yX6Vs-kGkl9ao-ozl8I8bHAnkVzkY00NHAH304ffHO3rkmFgW0?purpose=fullsize)](https://cleartax.in/s/cin-corporate-identification-number/)

Search using an existing LLP name or its previous name.

Open MCA Find LLPIN

It supports\:

- Existing LLP name.
- Previous LLP name.
- Starts with.
- Ends with.
- Exact match.
- Contains anywhere.

The results include LLP name, LLPIN, start date, end date and status. \[[Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html?utm_source=chatgpt.com)\]

This is useful for manually verifying sample LLPINs.

## 3\. MCA also has an LLP Master Data database

This is the more interesting discovery.

**MCA Corporate Data Management** (Official)

[![MCA Website : View Master Data - Learn by Quicko](https://images.openai.com/static-rsc-4/Sv3nN3ceQydL2S3Ti8pIgJm-d2iX8fh0paHozXjeztXidzjFnn_iFNqOdifVAXULUEFJ5rGQh3COOco0fjWLo82j1H6tY5DPDCZ5opf2wML8Jcr0NZWuv45S2s6-fCRYA4pRIWyNraf3CyZkJlxoCxyGDXHobSONNWLYSG6B4QgbKu2VaneKToEBrYHCLcYn?purpose=fullsize)](https://learn.quicko.com/mca-website-master-data)

The portal has separate sections for\:

- Company Master Details
- LLP Master Details
- Foreign Master Details

It also offers an Export Data option.

Open MCA CDM portal

This could potentially eliminate the need for a paid API.

We should investigate whether we can export the LLP master dataset and use it locally.

## 4\. What information does MCA store about LLPs?

According to MCA documentation and its LLP filing forms, LLP records contain information such as\:

| Field | Available from master data |
|--------|--------|
| LLPIN | Yes |
| LLP name | Yes |
| Incorporation date | Yes |
| Registered office | Yes |
| Number of partners | Yes |
| Number of designated partners | Yes |
| ROC | Yes |
| Contribution obligation | Yes |
| Business activity | Yes |
| LLP status | Yes |
| Annual return filing information | Available through relevant filing data |

Sources: MCA Master Data documentation and MCA LLP Form 11 instructions\.

## 5\. What I'd implement

I'd give CIN and LLPIN slightly different result experiences.

**Example: CIN result**

**L17110MH1973PLC019786** (Format valid)

Entity

**Company**

Listing

**Listed**

State

**Maharashtra**

Year

**1973**

Type

**Public**

Industry code

**17110**

---

**Example: LLPIN result**

**ADF-4098** (Format valid)

Entity

**LLP**

Listing

**Not applicable**

State

**Not encoded**

Year

**Not encoded**

Company type

**Not applicable**

Registry verification

**Not performed**

## My recommendation

Before spending money on FileSure, investigate the MCA CDM portal.

**One experiment I'd like you to do\:** Open the [mcacdm.nic.in](https://www.mcacdm.nic.in/company-master-details.php?utm_source=chatgpt.com), scroll to LLP Master Details, and try its Export Data option.

If it gives us a downloadable dataset containing LLPIN, incorporation date and state, we can build a fully offline lookup database for LLPs too.

That would give us a much more complete checker without paying per API request.

## Prompt:
27/12/2026, 14:26:37

but wont materdata be updated in future?

## Response:
27/12/2026, 14:26:38 · gpt-6

Exactly. That's the biggest weakness of using a downloaded MCA Master Data dataset.

**Master data is a snapshot, not a live database.** Companies and LLPs are continuously incorporated, renamed, converted, dissolved, struck off, etc.

## What happens if we use a downloaded dataset?

Imagine we download the LLP master data today (27 December 2026).

| Event | What happens to our local dataset? |
|--------|--------|
| New LLP incorporated tomorrow | Missing |
| LLP changes its name | Old name remains |
| LLP gets struck off | Might still show active |
| LLP changes registered office | Old address remains |
| LLP changes status | Old status remains |

This creates a data freshness problem.

## Three possible approaches

| Approach | Freshness | Cost | Complexity |
|--------|--------|--------|--------|
| Download MCA dataset once | Stale | Free | Low |
| Periodically refresh dataset | Depends on refresh frequency | Free | Medium |
| Live registry API | Potentially current | Paid | Low–medium |

### Option 1: Periodically refresh MCA data

Download the dataset weekly or monthly and replace your local database.

You could also retain the last-updated date and display\:

`Registry data last updated: 27 December 2026`

This is reasonable for a checker where real-time status isn't explicitly required.

### Option 2: Hybrid approach

This is what I'd actually prefer.

**User submits CIN / LLPIN**

**Local validation engine**

Decode all information available in the identifier

**Local MCA dataset lookup**

Find matching company or LLP records

**Optional live API verification**

Only when current registry information is needed

This gives you\:

- Fast bulk lookups.
- No paid API calls for every identifier.
- Better coverage than parsing alone.
- A way to refresh stale records when needed.

## But here's something important about your assignment

Read the requirements again\:

They never ask for\:

- Current company status.
- Current registered address.
- Latest company name.
- Real-time registry verification.

They ask what the CIN/LLPIN *means*\.

That means even if the MCA dataset is outdated, **the CIN decoder itself remains useful and accurate**, because its encoded segments don't change just because the company changes its registered office or status.

My recommendation: don't build a registry synchronization system for this assignment. It's unnecessary engineering.

Build the identifier decoder, clearly distinguish structural validity from registry existence, and use the MCA dataset only as an optional verification layer if time permits.

## Prompt:
27/12/2026, 14:32:33

but how will we doce LLPINs then

## Response:
27/12/2026, 14:32:33 · gpt-6

That's the one limitation: **unlike CIN, LLPIN doesn't encode the information we're trying to extract.**

We need to treat LLPINs differently.

## 1\. What can we decode from an LLPIN?

Example: `ADF-4098`

The format is\:

- First 3 characters: Alphabetic registration identifier.
- Last 4 characters: Numeric registration sequence.

We can validate\:

- Exactly 3 alphabetic characters.
- Exactly 4 digits.
- Correct overall structure.

But we cannot derive the state, incorporation year or listing status from those characters.

## 2\. So how do we get LLP details?

We have two options.

**Option A - MCA dataset**

Download the LLP Master Details dataset from the [MCA CDM portal](https://www.mcacdm.nic.in/company-master-details.php?utm_source=chatgpt.com)\.

Create a local lookup\:

```js
const llpDatabase = {
  "ADF-4098": {
    name: "Example LLP",
    state: "Delhi",
    incorporationYear: 2020
  }
};

function lookupLLP(llpin) {
  return llpDatabase[llpin] ?? null;
}
```

This is illustrative data, not an actual LLP record.

When someone enters an LLPIN\:

1. Validate its format.
2. Search the local database.
3. If found, return the registry information.
4. If not found, say `Not found in our dataset`, not `Invalid LLPIN`\.

**Option B - Live registry API**

Use FileSure or another provider to retrieve the record on demand.

This handles newly registered LLPs and potentially provides fresher information, but introduces API costs and dependencies.

## 3\. What should our results look like?

**ADF-4098** (Format valid)

Identifier type

**LLP**

Registry match

**Found**

Incorporation year

**2020**

State

**Delhi**

Listing status

**Not applicable**

Entity type

**Limited Liability Partnership**

Illustrative registry result, not a verified record for this LLPIN.

## 4\. My preferred implementation

I'd use a hybrid architecture\:

| Identifier | Primary method | Fallback |
|--------|--------|--------|
| CIN | Decode locally | MCA dataset for verification |
| LLPIN | MCA dataset lookup | Live API if available |

And importantly, show three separate outcomes\:

- (Valid) Structurally valid and registry record found.
- (Unverified) Structurally valid but no registry record available.
- (Invalid) Identifier format is incorrect.

**One thing we should investigate before coding\:** Does the MCA CDM LLP Master Details export contain the LLPIN, incorporation date and registered state? If yes, we can solve the LLP problem without an API for the assignment.

## Prompt:
27/12/2026, 15:00:14

give me a real llpin

## Response:
27/12/2026, 15:00:15 · gpt-6

Here's a real Indian LLPIN you can test\:

(Real LLP example)

**FLUORIANT HEALTHCARE LLP**

# AAW-3304

LLPIN · Registered LLP · RoC Mumbai

Source: Published LLP master-data listing.

[Copy LLPIN] [Open MCA lookup](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html)

Source: Published LLP master-data listing\.

### Verify it yourself

1. Open [mca.gov.in](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html?utm_source=chatgpt.com)\.
2. Search existing LLP name.
3. Select **Is**\.
4. Enter `FLUORIANT HEALTHCARE LLP`\.
5. Complete CAPTCHA and submit.

You should be able to retrieve its LLPIN and registration details. \[[Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html?utm_source=chatgpt.com); [List of Registered LLPs \| PDF \| Limited Liability Partnership](https://www.scribd.com/document/842572904/LLPs-2021-Power-Query?utm_source=chatgpt.com)\]

This is a useful test case for your LLPIN checker.

## Prompt:
27/12/2026, 15:01:36

how often does MCA data update?

## Response:
27/12/2026, 15:01:38 · gpt-6

> **Searched 13 websites**
>
> 
>
> Worked for a couple of seconds

**MCA does not appear to publish a fixed daily, weekly, or monthly refresh schedule for Company/LLP Master Data.** The important distinction is that the underlying master records and the downloadable CDM datasets are updated differently.

## 1\. MCA Master Data (individual lookup)

The individual company/LLP master record is updated when relevant filings are processed and approved by the Registrar of Companies (ROC).

For example\:

- New LLP incorporation → new record.
- Registered office change → updated record after processing.
- Partner/director changes → updated record after processing.
- Change in company status → updated record after the relevant action.

There can be a delay between approval and the updated information appearing in the public master-data view. Third-party guides report roughly 24-72 hours, but MCA does not guarantee that turnaround. \[[View Company Master Data V3: MCA Portal Guide (Company, DIN &amp; Director)](https://leagully.com/blog/mca-master-data-v3-portal-guide?utm_source=chatgpt.com); [MCA Master Data: How to Check Company &amp; LLP Details](https://www.insightsprecise.com/blog/mca-master-data/?utm_source=chatgpt.com); [MCA21 Application](https://www.mca.gov.in/MCA21/dca/WebHelp/Help_MCA21_English.pdf?utm_source=chatgpt.com#page=24)\]

## 2\. MCA CDM downloadable datasets

This is a different system.

The MCA Corporate Data Management portal offers\:

- Company Master Details
- LLP Master Details
- Export Data / Export LLP Data

However, I couldn't find an officially documented refresh frequency for these exports.

MCA describes CDM as a cleaned analytical data warehouse derived from MCA21 transactional data, rather than a guaranteed real-time registry feed. \[[CDM MCA \| Corporate Data Management Portal](https://www.mcacdm.nic.in/faq?utm_source=chatgpt.com); [Data\_Framework\_Datasets for upload.xlsx](https://www.mcacdm.nic.in/docs/Data_Framework_Datasets_ocr-20261120.pdf?utm_source=chatgpt.com#page=6)\]

## 3\. What this means for our project

I'd distinguish the two sources like this\:

| Data source | Freshness | Use |
|--------|--------|--------|
| CIN local decoder | Always current for encoded fields | Decode |
| LLPIN local validator | Always current for format rules | Validate |
| MCA individual master lookup | Updated following processed filings | Verify |
| MCA CDM export | Refresh schedule not established | Bulk lookup |
| FileSure API | Depends on provider's synchronization | Live verification |

## 4\. What I'd do

If we use the CDM dataset, store metadata alongside it\:

```json
{
  "source": "MCA CDM",
  "dataset": "LLP Master Details",
  "downloadedAt": "2026-12-27",
  "lastSourceUpdate": null
}
```

Notice that `downloadedAt` and `lastSourceUpdate` are different things. Never tell users the data is current as of today just because you downloaded it today.

**My suggestion\:** Before committing to the CDM approach, download the LLP dataset twice, a few days apart, and compare its records. Also inspect the portal's [mcacdm.nic.in](https://www.mcacdm.nic.in/?utm_source=chatgpt.com)\. That should help establish whether it is practical for maintaining a local LLP lookup database.

For this assignment, I'd still avoid promising real-time verification unless we have a genuinely live source.

## Prompt:
27/12/2026, 15:05:37

i am confused on what to do for llpin

## Response:
27/12/2026, 15:05:37 · gpt-6

Okay, let's simplify this. I think we're overcomplicating LLPINs because we're trying to make them work like CINs, when they fundamentally don't.

**My recommendation: build LLPIN support, but don't try to decode information that isn't encoded in the identifier.**

## 1\. What the assignment actually expects

The assignment asks for six things. Here's the situation\:

| Requirement | CIN | LLPIN |
|--------|--------|--------|
| Valid or invalid | Decode + validate | Format validation |
| Company or LLP | Company | LLP |
| Listed/unlisted | Decode | Not applicable |
| State | Decode | Requires registry |
| Incorporation year | Decode | Requires registry |
| Company type | Decode | LLP (not a company class) |

## 2\. Here's what I'd implement

**When someone enters a CIN**

`L17110MH1973PLC019786` (Valid format)

| Field | Result |
|--------|--------|
| Entity | Company |
| Listing | Listed |
| State | Maharashtra |
| Year | 1973 |
| Type | Public limited |

---

**When someone enters an LLPIN**

`AAW-3304` (Valid format)

| Field | Result |
|--------|--------|
| Entity | LLP |
| Listing | Not applicable |
| State | Not encoded |
| Year | Not encoded |
| Type | Limited Liability Partnership |

No API. No downloaded database. No stale records.

## 3\. But what about validating whether the LLP actually exists?

This is where we need to be precise.

There are two different validation results\:

- **Format valid\:** The identifier matches the LLPIN structure.
- **Registry verified\:** MCA confirms that the LLP exists.

We can confidently provide the first without an API.

For the second, we would need an MCA lookup or a registry-data provider.

Don't label a format-valid LLPIN as an existing LLP.

## 4\. Why I wouldn't integrate an API right now

The assignment doesn't ask for\:

- LLP name.
- Registered address.
- Current status.
- Partner information.
- Real-time registry verification.

Paying for an API just to retrieve additional information isn't necessary.

Instead, make the limitation explicit in the UI\:

> State and incorporation year are not encoded in an LLPIN. Registry verification is required to retrieve these details.

This is technically correct and demonstrates that you understand the identifier format.

## 5\. One thing I would add to make the UX better

When an LLPIN is entered, show an expandable explanation\:

**Understanding AAW-3304**

## AAW

Alphabetic part

## 3304

Numeric part

The identifier can be structurally validated, but these segments do not provide the state or incorporation year.

(Structure valid)

---

**My final call: Build the entire project without an API.**

- CIN: Fully decode locally.
- LLPIN: Validate locally and explain which details aren't encoded.
- Make no unsupported claims about registry existence.

I'd rather have a technically honest, polished checker than a complicated application with paid dependencies that aren't required by the task.

## Prompt:
27/12/2026, 15:18:53

[$github](app://connector_76869538009648d5b282a4bb21c3d157) checkout the cin checker on my account and please review it without basis brutally rate it against the requirements and amrking scheme as if you were there checker and tell me whats missing

## Response:
27/12/2026, 15:18:55 · gpt-6-t-mini

I’ll inspect your connected GitHub account, identify the CIN checker repository, then review the live app and code against the brief. I’ll score it like an evaluator, separating requirement coverage from engineering and polish.

I found `ABUDIYAAAA/cin-checker` on your connected account. I’m checking its README, source tree, deployment configuration and any tests now; then I’ll inspect the actual deployed experience if the repository exposes its URL.

The core implementation is in good shape, but I found a concrete correctness issue: LLP results are labelled “Unlisted” even though LLPIN does not encode listing status. I’m checking the exact failing CI job and the remaining UI/README details before I finalize the score and missing-submission checklist.

> **Retrieved GitHub profile information and accessible repositories**
>
> 
>
> **Reviewed CIN checker repository, implementation, tests, and deployment configuration**
>
> 
>
> **Analyzed CI results, latest commit, layout configuration, and FAQ component**
>
> 
>
> Worked for 43s

# CIN Checker - Brutal evaluator review

# 8.1/10

My provisional evaluator score

(Strong implementation)

**Repository\:** [ABUDIYAAAA/cin-checker](https://github.com/ABUDIYAAAA/cin-checker)

First impression: you've built considerably more than a basic CIN parser. The codebase has a proper validation engine, batch processing, file imports, CSV export, responsive result layouts, unit tests, end-to-end tests and CI.

However, I found a few issues that could cost you marks, including one important LLPIN classification problem and a failed GitHub Actions run.

I'm judging against the actual assignment, not how impressive the tech stack looks.

One limitation: I inspected the repository and its source code, but haven't independently rendered the deployed website in a browser. So the visual-design assessment is based on the implementation, not a verified live-device inspection.

## 1\. Scorecard

These are my estimated marks, not an official published marking scheme.

| Evaluation category | Weight | My score |
|--------|--------|--------|
| Functional correctness | 30 | 25 |
| CIN/LLPIN validation accuracy | 20 | 15 |
| UI/UX and visual design | 20 | 16 |
| Edge cases and usability | 15 | 14 |
| Code quality and testing | 10 | 9 |
| Deployment and submission readiness | 5 | 2 |
| **Total** | **100** | **81** |

The distinction between functionality and deployment matters: a good repository is not automatically a complete submission.

## 2\. Requirement-by-requirement assessment

### A. Functional requirements

(Mostly covered)

| Original requirement | Assessment | Verdict |
|--------|--------|--------|
| Paste multiple identifiers, one per line | Implemented | (Pass) |
| Valid/invalid | Format validation implemented | (Partial) |
| Explain exactly what's wrong | Multiple segment-level errors | (Pass) |
| Company or LLP | Both recognized | (Pass) |
| Listed/unlisted | CIN decoded | (Pass) |
| State | Lookup table | (Pass) |
| Incorporation year | Extracted from CIN | (Pass) |
| Company type | 12 classification codes | (Verify) |
| Responsive layout | Separate desktop and mobile results | (Pass in code) |
| Empty input | Inline error | (Pass) |
| Wrong input | Detailed errors | (Pass) |
| Very long input | Pagination and 5,000-line unit test | (Pass) |

The biggest distinction is that your application validates the *structure* of an identifier. It does not verify registration with MCA.

That's acceptable as a design choice, but the UI must not imply registry verification.

### B. Your implementation is stronger than the basic assignment

I particularly like these decisions\:

- Multi-issue validation instead of stopping at the first error.
- Character positions in CIN error messages.
- Support for Excel/Tally exports.
- Handling BOM and different dash characters.
- Duplicate detection.
- CSV formula-injection protection.
- Separate mobile result cards.
- Pagination instead of rendering every result in one giant table.
- No backend or third-party API dependency.

These are genuine product decisions, not just additional dependencies.

---

## 3\. The problems I found

This is the important section. There are issues I would fix before submitting.

### P0 - LLPIN is being incorrectly classified

In `src/lib/decoder.ts`, you have\:

```ts
return {
  ...base,
  valid: true,
  entity: "LLP",
  listing: "Unlisted",
  companyTypeCode: "LLP",
  companyType: "Limited Liability Partnership",
};
```

The problem is\:

**An LLP is not necessarily an unlisted entity. Listing status is not encoded in an LLPIN.**

You're making an inference that the identifier cannot support.

I'd change the data model so listing status can represent `null` or `Not applicable`, not just `Listed | Unlisted`\.

Likewise, don't present LLPIN registration validity as proof that the LLP exists.

(Must fix)

### P0 - Your GitHub Actions pipeline is failing

I checked the latest workflow run\:

**CI &amp; Production Gate** (Failed)

27 December 2026 · Latest inspected run

## Workflow failure

Commit: `43b03e4`

[Inspect failed GitHub Actions run](https://github.com/ABUDIYAAAA/cin-checker/actions/runs/52088635016?utm_source=chatgpt.com)

The workflow is configured to run\:

- Dependency audit
- Unit tests
- TypeScript
- ESLint
- Production build
- Playwright desktop/mobile tests

That's excellent infrastructure, but a failing production gate is a problem.

I haven't retrieved the specific failing job log yet, so I won't guess which step failed.

**Fix the failing run and get a green check before submission.**

### P1 - Format validation versus semantic validation needs refinement

Your decoder contains checks such as\:

```ts
if (regNumber === "000000") {
  errors.push("Invalid registration number...");
}
```

And\:

```ts
if (validTypeCode === "OPC") {
  if (listing === "Listed") {
    errors.push("One Person Companies cannot be listed...");
  }
}
```

These are useful domain checks, but there is a conceptual problem.

You're combining three distinct things\:

1. Character-level formatting.
2. Known CIN classification conventions.
3. Legal/domain plausibility.

These should ideally be represented separately.

For example\:

```ts
interface ValidationResult {
  formatValid: boolean;
  semanticValid: boolean;
  registryVerified: boolean;
  errors: string[];
  warnings: string[];
}
```

This would make your checker much more trustworthy.

Also, a five-digit NIC code passing a numeric regex does not establish that it is an allocated NIC code. Your implementation currently validates the numeric structure and derives a division label from the first two digits. Be careful about presenting every such code as confirmed valid.

### P1 - State codes need stronger verification

Your lookup table contains current and legacy mappings, which is good.

However, I would verify the mapping against historical MCA CIN conventions rather than treating every geographically recognizable state code as interchangeable.

For example, historical jurisdictions, reorganized states and ROC jurisdictions can differ.

You should also distinguish\:

- Recognized state code.
- Historical state code.
- Current ROC jurisdiction.

These aren't necessarily identical.

### P1 - Your `year` validation is too broad

You accept years between 1850 and the current year.

That catches obviously impossible values, but it doesn't establish that a particular company type or code was available in that year.

You do check OPC introduction in 2014, which is a nice start.

I'd avoid turning every plausible-looking year into a guaranteed valid incorporation year. Keep semantic warnings distinct from hard format errors.

### P2 - NIC industry mapping needs a source audit

Your industry lookup uses NIC-2004 division descriptions.

That's a reasonable approach, but I would want a documented source and a test for every mapped division.

Two things to address\:

- Some CINs may contain industry codes whose division isn't in your lookup table. You currently show the code without a label, which is good, but should explain that the description is unavailable.
- Your README calls these official mappings. Include the precise reference document or dataset and the applicable NIC version.

This is especially relevant because the example Reliance CIN contains `17110`, and you decode it as Textiles. That is useful, but don't imply that the five-digit code itself has been fully validated against the MCA registry.

### P2 - The empty state could do more

Your empty-input behaviour is functional, but the initial page could be more welcoming.

For a first-time CA or lawyer, I'd include\:

- One realistic example CIN.
- One realistic example LLPIN.
- A small "What gets decoded?" explanation.
- A subtle indication that data is processed locally.
- A clear sample-data action.

You already have a sample button and FAQ. I would make the first-use experience more self-explanatory rather than adding more features.

### P2 - Result semantics could be clearer

Your results table has columns for entity, listing, state, year, type and industry.

But for LLPs, fields like listing and company type should be explicitly shown as `Not applicable`, while state and year should be `Not encoded`\.

Those are different meanings. A dash `-` doesn't explain the distinction.

I'd also show a small note near the results\:

> Structural validation only. This tool does not confirm registration or current company status with MCA.

Your FAQ already explains this. Bring that information closer to the results too.

### P2 - Export behaviour

Your CSV export has formula-injection protection, which is excellent.

One issue: it exports only the currently filtered results, not necessarily all results. That's defensible, but the button currently says `Export CSV`, which could surprise a user who has filtered the list.

Rename it dynamically\:

- `Export all results`
- `Export 42 filtered results`

Or provide an explicit choice.

Also, your `handleCopy` silently ignores clipboard failures. Show a fallback error message instead.

---

## 4\. UI and design review

The code suggests a clean, restrained design\:

- Inter for regular text.
- JetBrains Mono for identifiers.
- White background.
- Dark navy text.
- Purple accent.
- Restrained red error states.
- Responsive result table/cards.

I like that direction for a professional compliance-oriented tool.

The page also has a FileSure-branded wordmark, appropriate metadata and a custom favicon.

But here is my criticism: **you may have optimized the information density more than the visual hierarchy.**

The target audience consists of professionals who want to understand results quickly.

I would make these elements visually prominent\:

1. Total identifiers checked.
2. Valid and invalid count.
3. Whether validation is structural or registry-based.
4. The individual identifier.
5. Specific explanation of each error.

I would also inspect the actual mobile screen to ensure the result cards don't become excessively tall for large batches.

My estimated design score is 16/20, pending live rendering.

---

## 5\. Code and testing review

(Strong)

This is one of your best areas.

| Area | What I found |
|--------|--------|
| Language | TypeScript |
| Framework | Next.js 15 |
| UI | Tailwind CSS 4 |
| Unit tests | Vitest |
| E2E | Playwright |
| Accessibility | axe-core |
| CI | GitHub Actions |
| Deployment config | Vercel static export |

Your test suite covers a lot more than the typical assignment submission.

Particularly good test cases\:

- Lowercase CIN normalization.
- Legacy state codes.
- OPC rules.
- Missing LLPIN hyphen.
- BOM-prefixed Excel CSV.
- Binary-file rejection.
- Duplicate identifiers.
- Long batches.
- CSV export.
- Mobile layout and horizontal overflow.
- Accessibility checks.

One caveat: tests written in the repository are not the same as tests successfully executed in CI. Your current workflow failed before even reaching the unit-test stage.

### Specific CI failure

I inspected the job steps. The failure occurred at\:

(Setup pnpm - failed)

Everything after it was skipped.

That means this isn't evidence of a broken application or failing tests. It is a CI environment/setup problem.

One thing I noticed: the package manager is pinned to `pnpm@11.18.0`, but your workflow uses `pnpm/action-setup@v4` without an explicit version.

I'd pin the workflow version to the package manager version in `package.json`, then rerun CI.

Don't change application code to fix a CI setup failure.

---

## 6\. The biggest missing item: submission requirements

This is where you could lose marks even with an otherwise excellent project.

The assignment requires four deliverables.

| Deliverable | Current evidence | Status |
|--------|--------|--------|
| Public live link | No confirmed deployment URL in README | (Unconfirmed) |
| Public GitHub repository | Repository is public | (Done) |
| Full AI conversations | No `ai-chats/` directory in repository | (Missing) |
| 5-minute demonstration video | No video linked in README | (Missing) |

Remember their explicit warning\:

> Without the AI chats and the video, the project is not reviewed.

This isn't an optional documentation detail. It is a submission gate.

Also, your repository README should prominently display\:

- Live application URL.
- Repository purpose and features.
- Screenshots.
- Setup instructions.
- Technology choices.
- Validation limitations.
- AI chat links and video link.

I would add a clear `Submission` section.

## 7\. Prioritized fixes

Here is the order I'd follow. Avoid spending time adding unnecessary functionality.

## Must fix before submission

/ completed %

## 8\. What I would NOT waste time building

You do not need\:

- A database.
- Authentication.
- A paid FileSure API.
- MCA scraping.
- Director information.
- Company address retrieval.
- Real-time registry monitoring.
- A complicated backend.

Your client-side architecture is appropriate for the stated requirements.

## 9\. Final verdict

**Estimated evaluation**

# 81/100

---

**What impressed me**

Strong batch workflow, detailed validation, error reporting, responsive implementation, thoughtful CSV handling and unusually comprehensive tests.

**What concerns me**

LLPIN result semantics, insufficient separation of validation levels, domain lookup accuracy that needs authoritative source verification, and incomplete submission deliverables.

---

**Would I shortlist this?**

Yes, based on the repository and implementation. But I would not consider it submission-ready until the LLPIN issue, deployment, CI and mandatory AI/video deliverables are resolved.

### My strongest piece of advice

Don't add more features. Refine the correctness of what you already built.

Your application is already substantially more sophisticated than a simple CIN decoder. The next few improvements should be about **trustworthiness, clarity and submission completeness**, not complexity.

Repository: [Open cin-checker](https://github.com/ABUDIYAAAA/cin-checker)\.

## Prompt:
27/12/2026, 15:25:07

can u check again? i have fixed some stuff?

## Response:
27/12/2026, 15:25:09 · gpt-6

> **Checked GitHub repository, connector, workflows, CI runs, and project files**
>
> 
>
> **Reviewing validation changes**
>
> I’m checking the latest run and expanded results, while comparing identifier rules against current official guidance. One concern is whether rejecting an LLPIN with serial `0000` is actually justified; that semantic rule may be too strict.
>
> **Reviewed validation changes**
>
> 
>
> **Searched 4 websites**
>
> 
>
> **Checked identifier validation constraints and latest CI status**
>
> 
>
> Worked for 22s

# Updated CIN Checker review - December 27

Okay, this is a meaningful improvement. I checked your latest commits, the changed decoder, results UI, lookup tables, README and GitHub Actions.

**You've addressed almost all the major issues from my previous review.**

Previous score

# 81/100

Updated estimated score

# 89/100

(8-point improvement)

My independent estimated evaluation, not an official score.

## 1\. What you've fixed successfully

| Previous criticism | Current situation |
|--------|--------|
| LLPIN incorrectly shown as unlisted | (Fixed) |
| No distinction between format and semantic validation | (Fixed) |
| No registry verification distinction | (Fixed) |
| Historical state codes | (Improved) |
| Missing NIC descriptions | (Improved) |
| Silent clipboard failure | (Fixed) |
| Unclear export filtering | (Fixed) |
| No validation disclaimer near results | (Fixed) |
| No expandable CIN breakdown | (Added) |
| Failed CI setup | (Resolved on subsequent run) |

### Particularly good: your validation model

I like the new distinction\:

```ts
valid: boolean;
formatValid: boolean;
semanticValid: boolean;
registryVerified: false;
errors: string[];
warnings: string[];
```

This is a much more honest validation model.

For example, a structurally correct CIN with an unknown state code can have\:

- `formatValid: true`
- `semanticValid: false`
- `valid: false`

And a historical state code can produce a warning without automatically rejecting the identifier.

That's exactly the sort of distinction a professional validation tool should make.

### The LLPIN results are now much better

You've correctly changed the interpretation\:

| Field | LLPIN result |
|--------|--------|
| Entity | LLP |
| Listing | Not applicable |
| State | Not encoded |
| Incorporation year | Not encoded |
| Company type | Limited Liability Partnership |

This is a substantial correctness improvement.

## 2\. Your UI improvements

The expandable CIN breakdown is probably my favourite new addition.

Implementation inspected in ResultsList.tsx

Instead of forcing users to understand the entire 21-character identifier, they can expand it and see the six segments individually.

That's useful for CAs and lawyers who need to explain why an identifier means what it means.

Other good changes\:

- Registration number is now a separate column.
- Unencoded and non-applicable values are distinguished.
- The validation disclaimer is visible near results.
- Clipboard failures are no longer silently swallowed.
- Filtered CSV exports communicate what they're exporting.
- Mobile also supports the expandable breakdown.

**I would keep this UI direction.** Don't redesign it just for the sake of redesigning it.

## 3\. CI status: major improvement

I checked the actual GitHub Actions jobs, not just the workflow configuration.

**Previous successful run** (Passed)

Commit b34d333

- Dependency audit
- Vitest
- TypeScript and ESLint
- Production build
- Playwright desktop and mobile

---

**Latest run** (In progress when checked)

Commit 242e896

- Dependency audit: passed
- Unit tests: passed
- Type-check and lint: passed
- Production build: passed
- Playwright: running

[View GitHub Actions](https://github.com/ABUDIYAAAA/cin-checker/actions)

Your earlier pnpm setup issue is resolved. The previous complete run passed all stages.

I haven't counted the newest run as successful until its E2E tests finish.

---

## 4\. Remaining technical issues

I wouldn't call this a 95+ submission yet. There are still things I'd challenge.

### P1 - Reconsider rejecting `0000` LLPIN serials

You currently reject\:

```ts
AAA-0000
```

with the error that the serial number cannot be zero.

Your regex accepts the format, but your semantic validation rejects it.

I couldn't establish an authoritative MCA rule that categorically reserves this serial. Unless you have a source proving it is invalid, don't invent a restriction.

I'd apply the same scrutiny to your `000000` CIN registration-number rejection.

**My recommendation\:** distinguish an unverified or unusual identifier from a proven invalid one.

### P1 - Your NIC mapping needs one more pass

Your latest README now specifies NIC-2004, which is much better.

However, your lookup table is a partial division map, not a complete validator of all possible NIC codes.

For example, your code accepts any five-digit numeric value as structurally correct, even if its division is unmapped.

That's fine provided the result says\:

- Five-digit format valid.
- NIC description unavailable.
- Registry validity not verified.

Don't claim the industry code is confirmed against MCA.

### P1 - State code classifications

You now have both current and historical codes.

That's good, but I'd be careful with the word `legacy`\.

A historical code can be a legitimate code on an older CIN. It shouldn't be treated as invalid simply because the state was reorganized.

Your current warning-based approach is preferable.

### P2 - LLPIN error-state consistency

Your valid LLPIN result has the new validation fields. Check every invalid LLPIN branch too.

In particular\:

- Missing hyphen.
- Invalid prefix.
- Invalid numeric suffix.
- Foreign LLP identification number.
- Zero serial number.

Make sure `formatValid`, `semanticValid`, `entity` and `errors` are consistently populated. A single malformed identifier shouldn't produce contradictory status fields.

## 5\. The biggest remaining submission problem

I checked the updated README. Unfortunately, your submission links are still placeholders.

```md
## Submission Links

- Live Application: (Add deployed Vercel URL here)
- AI Conversations: (Add ai-chats/ folder or links here)
- 5-Minute Demo Video: (Add demo video link here)
```

And the repository tree still doesn't contain an `ai-chats/` directory.

(Submission incomplete)

This is more important than another round of UI polishing.

The MCA itself provides a [mca.gov.in](https://mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html?utm_source=chatgpt.com) that can retrieve company/LLP records and their status. Your tool correctly avoids claiming to perform that registry lookup. \[[Find CIN](https://mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html?utm_source=chatgpt.com); [SPICe\+ &amp; linked filings](https://mca.gov.in/content/mca/global/en/help-faq/faqs/company-services.html?utm_source=chatgpt.com)\]

## 6\. Revised marking scheme

| Category | Weight | Updated marks |
|--------|--------|--------|
| Functional requirements | 30 | 28 |
| Validation correctness | 20 | 17 |
| UI/UX and design | 20 | 18 |
| Edge cases and usability | 15 | 14 |
| Code quality and testing | 10 | 10 |
| Deployment and submission | 5 | 2 |
| **Total** | **100** | **89** |

These marks are estimates. I haven't visually verified the deployed application or independently run the code locally.

## 7\. My final to-do list

In priority order\:

1. [ ] Reconsider the zero-serial restrictions and establish authoritative rules.
2. [ ] Audit all LLPIN invalid-result branches for consistent validation fields.
3. [ ] Finish the latest Playwright run.
4. [ ] Add the actual Vercel deployment URL.
5. [ ] Add the original AI conversation exports.
6. [ ] Record and link the five-minute demo.
7. [ ] Add screenshots to the README.

## My honest verdict

I think you've made the right improvements.

The biggest difference between the previous and current implementation is that you're no longer just decoding strings. You're now explicitly communicating what can be established from an identifier and what cannot.

That is important for your target audience.

**I would stop adding features now.** Fix the remaining correctness questions and complete the submission.

One thing I'd particularly emphasize in the demo: paste a mixture of valid CINs, LLPINs, malformed identifiers and historical state codes. Show the detailed breakdown, errors, filters and CSV export.

That five-minute demonstration can communicate the quality of this project far better than another ten features.

[github.com](https://github.com/ABUDIYAAAA/cin-checker?utm_source=chatgpt.com) · [Latest CI runs](https://github.com/ABUDIYAAAA/cin-checker/actions)

## Prompt:
27/12/2026, 15:27:40

[https://cin-checker.vercel.app/](https://cin-checker.vercel.app/)

what would rate this submission then

## Response:
27/12/2026, 15:27:43 · gpt-6

> **Searching the web**
>
> 
>
> **Listed browser tabs and retrieved preview tab context**
>
> 
>
> **Checking CIN Checker Deployment URLs**
>
>
> **Checked CIN Checker deployment URLs**
>
> 
>
> **Reassessing the submission**
>
> I’m confirming the deployed experience and separating the exact URL from an alternate preview. The product appears polished, but I’m keeping the score conditional until the submitted address is verified as the same deployment.
>
> **Searched 1 website**
>
> 
>
> Worked for 24s

Having a live deployment changes the submission score meaningfully: deployment is no longer just an unverified README placeholder. I’ll assess the actual deployed experience as well as the code and submission completeness, rather than simply adding points for having a URL.

I'd move the estimate from **89/100 to 92/100**\.

The deployed page I could inspect (`cin-checker-pi.vercel.app`\) presents a much more complete product than a bare assignment page. It has\:

- Clear product identity: **FileSure — MCA Format Reference Tool**
- Bulk CIN/LLPIN input, file upload and sample loading
- Focused FAQs explaining CIN structure, LLPINs, company types and NIC codes
- A clear privacy statement: processing happens locally in the browser
- An explicit disclaimer that it does not verify live MCA company status

### Updated estimated score

| Category | Score |
|--------|--------|
| Functional requirements | 28/30 |
| Validation correctness | 17/20 |
| UI/UX and design | 18/20 |
| Edge cases and usability | 14/15 |
| Code quality and testing | 10/10 |
| Deployment and submission | 5/5 |
| **Total** | **92/100** |

### What is still holding it back?

1. **Validation correctness\:** I'd still revisit the hard rejection of all-zero serial numbers unless you have an authoritative MCA rule supporting it.
2. **Submission completeness\:** Add the AI conversation records and demo video link to the README if those are required by the assignment.
3. **Functional verification\:** I inspected the deployed page, but couldn't run a full interactive test of its input, CSV export and edge cases.

One small caveat: the browser page I could inspect was on the `cin-checker-pi.vercel.app` hostname, not the exact `cin-checker.vercel.app` URL you sent. I couldn't independently load that exact alias.

**My verdict: 92/100.** This is now a strong submission. I wouldn't spend time adding more features; I'd focus on correctness, evidence and submission completeness.

## Prompt:
27/12/2026, 15:29:24

fixed ur changes check again

## Response:
27/12/2026, 15:29:34 · gpt-6

> **Reviewed recent commits, decoder files, README, and live page**
>
> 
>
> **Checked README placeholders and workflow status**
>
> 
>
> **Inspected deployment status, documentation, decoder tests, and deployment verification**
>
> 
>
> **Reviewing project status**
>
> I’m checking the latest code and documentation details, especially the serial-number validation, historical renaming, README placeholders, and deployment state. I’ll separate confirmed fixes from items that still need verification.
>
> **Searching the web**
>
> 
>
> **Searched GitHub for all-zero and remaining test cases**
>
> 
>
> Worked for 33s

I found a new commit on `main`\:

**`29d70a6` — “refactor: rename legacy state codes to historical and treat all-zero serials as warnings”**

That directly addresses the two correctness concerns I raised\:

- All-zero CIN and LLPIN serials are now warnings to verify against MCA, rather than automatic invalidations.
- State codes are now described as historical, which is clearer and avoids implying that an old identifier is necessarily invalid.

The decoder also keeps format validity, semantic validity and registry verification separate. That is the right model for this tool.

### Updated score: **93/100**

| Category | Score |
|--------|--------|
| Functional requirements | 28/30 |
| Validation correctness | 19/20 |
| UI/UX and design | 18/20 |
| Edge cases and usability | 14/15 |
| Code quality and testing | 10/10 |
| Deployment and submission | 4/5 |
| **Total** | **93/100** |

### Two things still outstanding

**1\. README submission links**

I checked the latest README, and these are still placeholders\:

- Live application URL
- AI conversations (`ai-chats/`\)
- 5-minute demo video

You've supplied the live URL here, but it should also be in the repository.

**2\. Latest CI run**

(Passed) Security audit, unit tests, type-check and lint.

(Running) Production build; Playwright desktop/mobile E2E tests haven't started yet.

I wouldn't call the latest commit fully verified until those finish.

### My verdict

The changes are good. The all-zero serial correction is particularly important because it avoids pretending we know an MCA restriction that we haven't established.

I'd put this at **93/100 right now**, with a realistic path to 95+ once the CI run passes and the submission materials are complete.

I would not add more features. Finish the documentation and demo, verify the final deployment matches the latest commit, and submit.



---
Powered by [ChatGPT Exporter](https://www.chatgptexporter.com)