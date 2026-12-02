import { NextResponse } from "next/server";
import { ensurePushSchema } from "../../../../lib/firebase-push-server";
import { query } from "../../../../lib/db";
import { sendEmail } from "../../../../lib/email";
import { jokaEmailTemplate } from "../../../../lib/email-templates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Title = { id: number; title?: string; release_date?: string; overview?: string; poster_path?: string | null; genre_ids?: number[]; popularity?: number };
type Recipient = { id: string; email: string; label: string; favorite_genres: string[] };

function darMonth() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone:"Africa/Dar_es_Salaam", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).map((part)=>[part.type,part.value]));
  return { year:Number(parts.year), month:Number(parts.month), day:Number(parts.day) };
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error:"Unauthorized" },{status:401});
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (!apiKey) return NextResponse.json({ error:"TMDB is not configured" },{status:503});
  await ensurePushSchema();
  const { year, month, day } = darMonth();
  const monthKey = `${year}-${String(month).padStart(2,"0")}`;
  const monthName = new Intl.DateTimeFormat("en",{month:"long",timeZone:"Africa/Dar_es_Salaam"}).format(new Date(Date.UTC(year,month-1,15)));
  const start = `${monthKey}-${String(day).padStart(2,"0")}`;
  const end = new Date(Date.UTC(year,month,0)).toISOString().slice(0,10);
  const origin = (process.env.NEXT_PUBLIC_APP_URL || "https://joka-flix.vercel.app").replace(/\/$/,"");

  try {
    const [releaseResponse, genreResponse] = await Promise.all([
      fetch(`https://api.themoviedb.org/3/discover/movie?api_key=${apiKey}&include_adult=false&sort_by=popularity.desc&primary_release_date.gte=${start}&primary_release_date.lte=${end}&page=1`,{cache:"no-store"}),
      fetch(`https://api.themoviedb.org/3/genre/movie/list?api_key=${apiKey}&language=en-US`,{cache:"no-store"}),
    ]);
    if (!releaseResponse.ok || !genreResponse.ok) throw new Error("Could not fetch this month’s movie releases.");
    const releaseData = await releaseResponse.json() as { results?: Title[] };
    const genreData = await genreResponse.json() as { genres?: Array<{id:number;name:string}> };
    const titles = (releaseData.results || []).filter((item)=>item.title && item.release_date && item.poster_path);
    const genreNames = new Map((genreData.genres || []).map((genre)=>[genre.id,genre.name]));
    const recipients = await query<Recipient>(`select u.id,u.email,coalesce(nullif(u.name,''),nullif(u.username,''),'movie fan') as label,
      coalesce(array(select favorite_genre from (
        select unnest(w.genres) as favorite_genre from user_watch_later w where w.user_id=u.id
        union all select unnest(r.genres) as favorite_genre from user_title_ratings r where r.user_id=u.id
      ) saved group by favorite_genre order by count(*) desc limit 3),'{}') as favorite_genres
      from "user" u join user_notification_preferences p on p.user_id=u.id
      where p.release_emails_enabled=true and u.email is not null and u.email<>'' order by u.id limit 500`);
    let sent=0, failed=0, skipped=0;
    for (let offset=0; offset<recipients.rows.length; offset+=8) {
      const batch=recipients.rows.slice(offset,offset+8);
      const settled=await Promise.allSettled(batch.map(async (recipient)=>{
        const reservation=await query(`insert into user_release_email_log(user_id,month_key) values($1,$2) on conflict do nothing returning user_id`,[recipient.id,monthKey]);
        if (!reservation.rows.length) { skipped+=1; return; }
        try {
          const preferred=(recipient.favorite_genres || []).map((value)=>value.toLocaleLowerCase());
          const picks=[...titles].sort((a,b)=>{
            const score=(item:Title)=> (item.genre_ids||[]).reduce((sum,id)=>sum+(preferred.includes((genreNames.get(id)||"").toLocaleLowerCase())?1:0),0);
            return score(b)-score(a) || (b.popularity||0)-(a.popularity||0);
          }).slice(0,4);
          const pickedGenres=recipient.favorite_genres?.length ? recipient.favorite_genres.slice(0,2).join(" and ") : "fresh stories";
          const template = jokaEmailTemplate({
            eyebrow: "Your monthly movie map",
            title: `${monthName} is bringing new stories`,
            preview: `A few ${monthName} releases picked for your ${pickedGenres} taste.`,
            body: `Hi ${recipient.label}, we picked a few upcoming movies for your ${pickedGenres} taste. Browse the release calendar and save anything you’re looking forward to.`,
            ctaLabel: `Explore ${monthName} releases`,
            ctaUrl: `${origin}/time-based`,
            heroImage: `${origin}/illustrations/monthly-releases.jpg`,
            sectionTitle: `On the calendar for ${monthName}`,
            cards: picks.map((item) => ({ title: item.title || "Coming soon", href: `${origin}/movie/${item.id}`, imageUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : undefined, meta: item.release_date || "Release date coming soon" })),
            footerNote: "You’re receiving this because you turned on monthly release emails in your JokaFlix settings. Manage your preferences from your profile.",
          });
          await sendEmail({to:recipient.email,subject:`${monthName} on JokaFlix: movies to look forward to`,...template});
          sent+=1;
        } catch(error) {
          await query(`delete from user_release_email_log where user_id=$1 and month_key=$2`,[recipient.id,monthKey]);
          throw error;
        }
      }));
      failed+=settled.filter((result)=>result.status==="rejected").length;
    }
    return NextResponse.json({ok:true,month:monthKey,releaseCount:titles.length,recipientCount:recipients.rows.length,sent,failed,alreadySent:skipped});
  } catch(error) {
    console.error("Monthly release email failed",error);
    return NextResponse.json({error:"Could not prepare monthly release emails."},{status:502});
  }
}
