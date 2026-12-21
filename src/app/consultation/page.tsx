import { CalendarDays, Clock3, Compass, MessageCircle, Target } from "lucide-react";
import AuraHeader from "@/components/layout/AuraHeader";
import AuraFooter from "@/components/layout/AuraFooter";
import PurityAuraBackdrop from "@/components/effects/PurityAuraBackdrop";
import AuraMotion from "@/components/effects/AuraMotion";
import ConsultationForm from "@/components/consultation/ConsultationForm";
import { SUSAN_BOOKING_URL } from "@/lib/booking/susan";

export const metadata={title:"Talk with Susan | Purity of Hearts",description:"Book a 30-minute conversation with Susan Wagner or submit a consultation inquiry."};

export default function ConsultationPage(){
 const reasons=[[MessageCircle,"Coaching practice"],[Compass,"Culture & leadership"],[Target,"Growth & direction"],[CalendarDays,"Programs & availability"]];
 return <div className="aura-page consultation-page"><AuraMotion/><main className="aura-shell aura-inner-page"><PurityAuraBackdrop/><div className="aura-hatch" aria-hidden="true"/><AuraHeader/>
   <section className="aura-consult-grid">
    <div className="aura-consult-copy" data-aura-reveal><span className="aura-outline-pill"><MessageCircle size={15}/> Start a conversation</span><h1>Tell Susan what<br/>you're <span>building.</span></h1><p>Choose an available time for a 30-minute conversation with Susan, or send a consultation inquiry with more context about your goals.</p><div className="aura-hero-buttons"><a href={SUSAN_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="aura-primary-button"><CalendarDays size={16}/> Book 30 minutes with Susan</a></div><div className="aura-consult-reasons">{reasons.map(([Icon,label])=>{const I=Icon as typeof MessageCircle;return <span key={label as string}><I size={16}/>{label as string}</span>})}</div><p className="aura-consult-note"><Clock3 size={15}/> Availability, fit, and pricing are discussed directly with Susan.</p></div>
    <div className="aura-form-shell" data-aura-reveal><ConsultationForm/></div>
   </section>
   <AuraFooter/>
 </main></div>
}
