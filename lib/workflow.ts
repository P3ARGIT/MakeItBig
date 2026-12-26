import { services, serviceSlugs } from './services';
/** Stored in English, whatever language the visitor uses. */
export const serviceOptions:readonly string[]=serviceSlugs.map(slug=>services[slug].en.name);
export const finishOptions=['Fully coated and painted','Smooth and ready to paint','Raw / unfinished','Help me choose','Digital model only'] as const;
export const questions=[
 'What do you need help with? Choose a service to get started.',
 'Tell me about your project. What are we making, roughly how big is it, and how will it be used?',
 'What finish do you have in mind?',
 'Do you already have any useful files? You can add sketches, reference photos, a PDF brief, or STL / OBJ models. It is also fine to continue without files.',
 'Your project brief is ready. Would you like to book a meeting, or talk to Dries directly?'
];
export type Brief={conversation_id:string;step:number;service:string;description:string;finish:string;files_ready:number};
export type Meeting={id:string;starts_at:number;duration:number;timezone:string;name:string;email:string;status:string};
export const briefText=(b:Partial<Brief>,files:{name:string}[]=[],meeting?:Meeting|null)=>[b.service&&'Service: '+b.service,b.description&&'Project: '+b.description,b.finish&&'Preferred finish: '+b.finish,files.length&&'Files available: '+files.map(f=>f.name).join(', '),meeting&&`Meeting ${meeting.status==='confirmed'?'confirmed':'requested'}: ${new Date(meeting.starts_at).toLocaleString('en-GB',{timeZone:meeting.timezone})} (${meeting.timezone}), ${meeting.duration} minutes`,meeting&&`Contact: ${meeting.name} — ${meeting.email}`].filter(Boolean).join('\n\n');
