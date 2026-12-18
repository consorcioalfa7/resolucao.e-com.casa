import { PoloniaClient } from "@/components/PoloniaClient";
import { PoloniaExpiredError, verifyPoloniaToken } from "@/lib/polonia-token";

export function PoloniaPage({ token }: { token?: string }) {
  if (!token) return <PoloniaEnded />;
  let data;
  try {
    data = verifyPoloniaToken(token);
  } catch (err) {
    return <PoloniaEnded expired={err instanceof PoloniaExpiredError} />;
  }
  return (
    <PoloniaClient
      token={token}
      caseRef={data.caseRef}
      voucherCents={data.voucherCents}
      paidPlnCents={data.paidPlnCents}
      customerName={data.name ?? ""}
      customerEmail={data.email ?? ""}
      expiresAt={data.exp}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}

function PoloniaEnded({ expired = false }: { expired?: boolean }) {
  return (
    <section className="card">
      <p className="eyebrow">🎄 E-com.casa · Wesołych Świąt</p>
      <h1>{expired ? "Ten bon już wygasł" : "Nie udało się zweryfikować tego linku"}</h1>
      <p>
        Przepraszamy za kłopot. Prosimy napisać na{" "}
        <a href="mailto:support@e-com.casa">support@e-com.casa</a> — nasz zespół
        pomoże i wyjaśni sprawę zakupu dokonanego za pośrednictwem naszego
        usługodawcy płatniczego.
      </p>
    </section>
  );
}
