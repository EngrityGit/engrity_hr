import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Search, Save, CheckCircle, XCircle, User, MapPin, Phone, BookOpen, ChevronDown, ChevronUp, MessageSquare, Award, Edit3 } from 'lucide-react'
import { db } from '../lib/db'
import { useAuth } from '../contexts/AuthContext'
import { useAudit } from '../contexts/AuditContext'
import './Pages.css'

// ─── Question Scripts from the uploaded documents ─────────────────────────────
const QC_SCRIPT = {
  id:'qc', label:'QC Inspector Script', color:'var(--blue)',
  intro:`SCRIPT FOR HIRING CALLS — Never ask about children, marital status, age, personal family questions.\n\nHi - Am I speaking with ___________? Great, this is [Name] calling from Engrity Inspections and I would like to pre-screen your resume and add you to our database for upcoming positions that match your skill set. Do you have a few minutes to proceed?`,
  sections:[
    { id:'prescreening', label:'Pre-Screening Questions', fields:[
      {key:'certType',label:'CWB Level (1/2/3) or API 510/570',type:'text',hint:'Usually jot down API 570 or 510 with the year behind it as the expiry date'},
      {key:'currentlyWorking',label:'Currently Working?',type:'bool'},
      {key:'whenAvailable',label:'If yes, When Available',type:'text'},
      {key:'workingWeekends',label:'Weekends working? Sat/Sun?',type:'text'},
      {key:'location',label:'Where are you Currently Located',type:'text'},
      {key:'noticePeriod',label:'Notice Period Required',type:'text'},
      {key:'adCheck',label:'A&D — Good? (Alcohol & Drugs)',type:'bool',hint:'Check mark if okay, X if not okay'},
      {key:'safetyTickets',label:'Safety Tickets (CSTS, H2S, CS, FP, WHMIS)',type:'text'},
      {key:'workLocations',label:'Good in City/Outside City/Short/Long Term?',type:'text'},
      {key:'clientSites',label:'Have you worked at? (CNRL, Suncor, Kearl Lake, Albian)',type:'text'},
      {key:'contractorEmployee',label:'Contractor or Employee?',type:'select',opts:['','Contractor','Employee','Either'],hint:'If No: "It is okay not to be set up as a contractor, we actually prefer employees"'},
      {key:'rateExpectation',label:'Rate Expectation ($/hr or Salary)',type:'text'},
      {key:'fabShopModYard',label:'Fab Shop or Mod Yard experience (years)',type:'text'},
      {key:'physicalFitness',label:'Physical Fitness — any limitations?',type:'text',hint:'Never ask them to rate themselves out of 10. Ask: "Is there anything holding you back from climbing ladders or confined spaces?"'},
    ]},
    { id:'productCategory', label:'Product Category Ratings (1-10)', fields:[
      {key:'piping',label:'Piping',type:'rating',hint:'Criticality is in the shop experience. 5 pts for shop, 5 pts for field. How much time in shop vs field?'},
      {key:'pressureVessels',label:'Pressure Vessels',type:'rating',hint:'5 pts repairs, 5 pts shop fabrication'},
      {key:'boilers',label:'Boilers',type:'rating',hint:'10 pts for field fabrication'},
      {key:'pipeline',label:'Pipeline',type:'rating',hint:'5 pts for field and 5 pts for shop'},
      {key:'structural',label:'Structural',type:'rating',hint:'5 pts for shop prefab and 5 pts for field welding'},
      {key:'piles',label:'Piles (Steel Pile Caps)',type:'rating',hint:'5 pts for shop and 5 pts for field welding'},
      {key:'furnace',label:'Furnace',type:'rating',hint:'10 pts for field repairs'},
      {key:'tanks',label:'Tanks',type:'rating',hint:'10 pts — storage units, may involve confined spaces'},
      {key:'computerSkill',label:'Computer Skill',type:'rating',hint:'5 pts Excel, 2 pts Blue Beam, 2 pts Adobe, 1 pt Acorn'},
      {key:'totalExperience',label:'Total QC Experience (years)',type:'text',hint:'Looking for 15-20 years optimum. >30 years too old for safety. <5 years usually not enough'},
      {key:'shutdownExperience',label:'Shutdown Experience',type:'text'},
    ]},
    { id:'technicalSkill', label:'Technical Skill Questions (0-10 pts each)', fields:[
      {key:'itp',label:'ITP — Inspection Test Plan (10 pts)',type:'rating10',questions:[
        'What is your experience with ITPs — created or followed? (2 pts each)',
        'What documents are required to create an ITP? (Correct: PO, Scope, Tech Specs, Code of Construction — 2 pts)',
        'What information will there be on the ITP? (Correct: different stages — 2 pts)',
        'What is the difference between a Hold Point and a Witness Point? (Correct: Hold = cannot proceed without approval; Witness = inform, if unavailable can proceed — 2 pts)',
      ]},
      {key:'drawings',label:'Drawings — ISO, PID, GA (10 pts)',type:'rating10',questions:[
        'What drawings have you come across? (Correct: P&IDs, Isos, PV, GA — 2 pts)',
        'Information on an Isometric Drawing? (Correct: Bill of Materials, Engineer stamp, Pipe dimensions, as built stamp, line details — 2 pts)',
        'What information on a P&ID? (Correct: Pump #s, line drawings, flow directions, instrument #s — 2 pts)',
        'Familiar with Structural Drawings? What do you see? (Correct: more sectional details — 2 pts)',
        'What is CJP in a drawing? (Correct: Complete Joint Penetration — 2 pts)',
      ]},
      {key:'codes',label:'Codes — ASME/API/CSA (10 pts)',type:'rating10',questions:[
        'What codes have you worked with? (B31.3 or W59 — 1 pt)',
        'B31.3: Repair on a weld for spot/random RT — what happens? (2 tracers, if 1 fails → 2 more, if 1 fails → RT all in lot — 4 pts)',
        'Weld reinforcement for ¼" to ½" per B31.3? (Correct: ⅛" or 3mm — 2 pts)',
        'Minimum gap for socket welds per B31.3? (Correct: 1.5mm or 1/16" — 2 pts)',
        'Code for welder qualifications? (Correct: ASME Section 9 — 1 pt)',
      ]},
      {key:'materialReceiving',label:'Material Receiving — Check MTRs (10 pts)',type:'rating10',questions:[
        'Experience receiving materials? (Yes/No — 2 pts)',
        'How to verify correct material? (Correct: per drawing, PO, MTR, no damage — 2 pts)',
        'How to verify MTR is correct? (Correct: heat number matches — 2 pts)',
        'Code to verify material grade? (Correct: ASME Section 2, Parts A-D — 2 pts)',
        'Piping material grades encountered? (A106/A333 for pipe, A105/A350 for flanges, A234/A420 for fittings — 2 pts)',
      ]},
      {key:'wpsPqr',label:'WPS/PQR/WQR (10 pts)',type:'rating10',questions:[
        'Experience with WPS/PQR — follow or create? (2 pts)',
        'How to confirm correct WPS? (Correct: compare WPS to scope of work — 2 pts)',
        'Documents needed to create WPS? (Correct: Scope, Drawings, Code — 2 pts)',
        'F# for E6010 and E7018? (Correct: F3 and F4 — 1 pt)',
        'How to verify welder qualifications on site? (WQR, B-Pressure Tickets, CWB tickets, JM ticket — 2 pts)',
        'Essential variables on test tickets? (F#, P#, Pipe Dia, Progression, Position, Backing, Process, Materials — 2 pts)',
      ]},
      {key:'inProgressWelding',label:'In-Progress Welding (10 pts)',type:'rating10',questions:[
        'During welding, what do you inspect? (5 items: rod oven plugged in, preheat, heat input, interpass temp, rods — 2 pts)',
        'Formula for heat input? (H = Voltage × Amperes ÷ Travel Speed × 60 — 2 pts)',
        'Holding temp for E-7018 rods? (Correct: 100°C / 50-250°F — 2 pts)',
        'Allowed fit-up overlap/misalignment? (Correct: as per WPS — 2 pts)',
        'How to avoid pipe distortion? (Welding techniques — staggering or clamping to structure — 2 pts)',
      ]},
      {key:'finalWeldInspection',label:'Final Weld Inspection (10 pts)',type:'rating10',questions:[
        'Document to refer before visual inspection of piping welds? (Correct: Drawings, code B31.3 — 2 pts)',
        'Table in code? (Correct: 341.3.2 — 2 pts)',
        'Height of root for ¼" wall pipe and below? (Correct: 1/16" — 2 pts)',
        'Size of porosity allowed for process piping per B31.3? (Correct: ZERO — 2 pts)',
        'What to do with undercut? (Correct: grind smooth or filled — 2 pts)',
      ]},
      {key:'ndtInspection',label:'NDT — Film/Report/Tracer (10 pts)',type:'rating10',questions:[
        'Review RT films? If yes, per which code? (ASME Section 5 — 1 pt)',
        'What do you check when reviewing RT film? (Density, IQI — 1 pt; visible wires per ASME S5 A2 — 1 pt)',
        'Experience with UT? What do you check in report? (code acceptance, calibration, tech quals, requests — 2 pts)',
        'Experience with MT? What current? (Correct: AC alternating current — 2 pts)',
        'Experience with PT? What to check in report? (Consumables, sign off — 1 pt; Article 6 for PT — 1 pt)',
      ]},
      {key:'hydroTest',label:'Hydro Test — Gauges (10 pts)',type:'rating10',questions:[
        'Pre-hydro walkdown — what to check? (Correct: all welds complete on pressure boundary — 2 pts)',
        'How many gauges? Where? (Min 2 — low point and high point — 2 pts)',
        'Which gauge shows test pressure? (Correct: top gauge/high point — 2 pts)',
        'Maximum range of pressure gauges? (Correct: 4× test pressure — 2 pts)',
        'Items in a hydro test package? (marked P&ID, pressure test report, release, gauge calibration — 2 pts)',
      ]},
      {key:'flangeInspection',label:'Flange Face Inspection (5 pts)',type:'rating5',questions:[
        'Code for damage on flange face? (Correct: B16.5 — NOT B31.3 — 5 pts)',
      ]},
      {key:'torquing',label:'Torquing (5 pts)',type:'rating5',questions:[
        'Witnessed torquing? How many passes? (Correct: 3-4 passes: 30%, 60%, 100%, and once all around — 5 pts)',
      ]},
      {key:'finalWalkdown',label:'Final Walk Down (5 pts)',type:'rating5',questions:[
        'What to check on final walkdown? (check v/v installed, v/v direction, flanges torqued, proper supports, overall completion — 5 pts)',
      ]},
      {key:'ab8381',label:'AB-83/AB-81/AB-40 (10 pts)',type:'rating10',questions:[
        'AB-83: Items required? (WPS, Code, line #, hydro test pressure, % NDT, signed by contractor/owner/client — 3 pts)',
        'AB-81: Items required? (Type/location of plant, description, designation, ABSA tracking #, engineer/contractor — 3 pts)',
        'AB-40: Items required? (A-number, equipment #, design conditions, description, location, work performed, heat treatment, test results, ABSA signature/date — 3+1 bonus pts)',
      ]},
      {key:'turnover',label:'Turnover (10 pts)',type:'rating10',questions:[
        'Done Turnover from start to finish? (2 pts)',
        'Weld mapping software? (Blue Beam, Acorn, Adobe Pro — 2 pts)',
        'Created and maintained welding logs? (2 pts)',
        'Created and completed statutory forms? (2 pts)',
        'Experience with calibration logs? (2 pts)',
      ]},
    ]},
    { id:'softSkills', label:'Soft Skills Questions (1-10)', fields:[
      {key:'sq1',label:'Q1 — Teamwork',type:'rating',questions:['Identify a problem and how you worked with Construction to solve it. Describe teamwork experience in detail.']},
      {key:'sq2',label:'Q2 — Communication',type:'rating',questions:['Situation where your communication with construction did not go well. What did you do to correct it?']},
      {key:'sq3',label:'Q3 — Responsibility',type:'rating',questions:['Situation where you demonstrated taking responsibility for a QC problem.']},
      {key:'sq4',label:'Q4 — Problem Solving',type:'rating',questions:['Action if QA informed you about a grinding gouge near the weld? (Correct: investigate depth of undercut, evaluate per code — 12.5% tolerance)']},
      {key:'sq5',label:'Q5 — Resourcefulness',type:'rating',questions:['Action if material arrived and MTRs came as a 3000-page file? (Correct: find MTR manually by heat number — no bookmarks/searches/filters, skip through pages)']},
    ]},
  ]
}

const EI_SCRIPT = {
  id:'ei', label:'E&I Inspector Script', color:'var(--purple)',
  intro:`Questions for E/I Inspectors — 50 possible points\n\nHave you ever done inspections on cables, cable tray, terminations, equipment torquing, junction box installations?`,
  sections:[
    { id:'ei_questions', label:'E&I Technical Questions (5 pts each)', fields:[
      {key:'cables',label:'Cable/tray/termination/torquing/JB experience? (5 pts)',type:'bool'},
      {key:'drawings',label:'Can you read termination & wiring drawings with proficiency? (5 pts)',type:'bool'},
      {key:'terminalStrip',label:'Missing terminal strip block ID — what would you do? (5 pts)',type:'text',hint:'Correct: make a deficiency item on inspection record'},
      {key:'inspectionPackage',label:'Creating cable tray inspection package — what paperwork? (5 pts)',type:'textarea',hint:'Correct: location layout, list of tray tags, inspection check sheets, specs, tray installation standards, any RFIs/FCRs'},
      {key:'torqueValue',label:'Torquing equipment — how to find torque value? (5 pts)',type:'textarea',hint:'Correct: check equipment first, then manufacturer manual, then code book'},
      {key:'ppe',label:'PPE in a Live (energized) MCC Building? (5 pts)',type:'textarea',hint:'Correct: hard hat, safety glasses, steel toed boots, FR coveralls with stripes, arc flash clothing, gloves, gas monitor, intrinsically safe radios'},
      {key:'handSwitch',label:'Inspecting an electrical hand switch — what to look for? (5 pts)',type:'textarea',hint:'Grounding complete, mechanisms functioning, breaker/fuses proper size, cleanliness/damage, megger phase-to-phase and phase-to-ground, torque of bolted connections, line on top/load on bottom, lamacoid installed'},
      {key:'multimeter',label:'Experience with multimeters & loop tests on circuits? (5 pts)',type:'bool'},
      {key:'meggerVoltage',label:'At what voltage to megger a 600V rated cable? (5 pts)',type:'text',hint:'Correct: 1000V typically (may vary by company standards)'},
      {key:'expansionJoint',label:'Long cable tray — how to determine if expansion joint needed? (5 pts)',type:'textarea',hint:'Check prints/notes, standards/specs, RFI/deviations, manufacturers installation standard'},
      {key:'ncr',label:'What is an NCR? Example? (5 pts)',type:'textarea',hint:'Non Compliance Report — deviation from product/process/procedure/compliance specifications'},
      {key:'powerCableTests',label:'Typical tests for power cables? (5 pts)',type:'textarea',hint:'Continuity test, insulation resistance test, Hi-Pot/Di-Electric test for shielded MV cables >1000V'},
      {key:'rfi',label:'What is an RFI? Example? (5 pts)',type:'textarea',hint:'Request for Information — problem in construction needing client solution'},
      {key:'itp',label:'What is an ITP? Explain. (5 pts)',type:'textarea',hint:'Inspection Test Plan — document outlining inspection stages and hold/witness points'},
    ]}
  ]
}

const COATING_SCRIPT = {
  id:'coating', label:'Coating Inspector Script', color:'var(--amber)',
  intro:`Questions for Coating Inspectors\n\nDetermining surface cleanliness standard and application standard requires knowledge of SSPC standards.`,
  sections:[
    { id:'coating_basic', label:'Coating Basics', fields:[
      {key:'sspcSP6',label:'1. SSPC SP-6 surface prep standard (3 pts)',type:'rating5',questions:['What does SSPC SP-6 represent? (Correct: Commercial Blast Cleaning — 3 pts)']},
      {key:'holidayLowVoltage',label:'2. Holiday Testing — Low Voltage (3 pts)',type:'rating5',questions:['Which holiday testing for coating thickness under 20 mils DFT? (Correct: low voltage holiday testing — 3 pts)','Voltage of wet sponge holiday tester? (Correct: 67.5 volts — 3 pts)']},
      {key:'holidayHighVoltage',label:'3. Holiday Testing — High Voltage (3 pts)',type:'rating5',questions:['Average DFT of below-ground coating pipe is 40 mils — what equipment? (Correct: High Voltage — 3 pts)']},
      {key:'coatingTesting',label:'4. Coating Testing (3 pts each + 1 bonus)',type:'rating5',questions:['Purpose of X-cut or dolly pull test? (Correct: Adhesion Test — 3 pts)','What is a shore D? (Correct: Hardness Test — 3 pts)','How often to calibrate DFT gauge? (Correct: daily — 3 pts)']},
      {key:'finalWalkdown',label:'5. Final Walkdowns (5 pts)',type:'rating5',questions:['Most important thing before final walkdown with client? (Correct: ensure own walkdown done and all deficiencies fixed — 5 pts)']},
      {key:'documentation',label:'6. Documentation (5 pts per answer)',type:'rating10',questions:['Do you verify coating reports? Key points? (Correct: date, correct coating material, surface prep/application conditions, verify spec compliance — 5 pts)','How to verify coating contractor inspection equipment is up to date? (Correct: verify certification of calibration, keep copy — 5 pts)']},
    ]}
  ]
}

const NDT_MAGNETIC = {
  id:'ndt_mt', label:'NDT — Magnetic Particle', color:'var(--teal)',
  intro:'Questions for NDT Inspectors — Magnetic Particle testing knowledge assessment.',
  sections:[
    { id:'ndt_mt_q', label:'Magnetic Particle Questions (Multiple Choice)', fields:[
      {key:'mt1',label:'1. Magnetic lines of force — which is NOT a property?',type:'mc',opts:['a) They form closed loops','b) Density increases with distance from poles ✓ CORRECT','c) They are considered to have direction','d) They seek paths of least reluctance']},
      {key:'mt2',label:'2. Electromagnet — field is strongest:',type:'mc',opts:['a) After current ceases to flow','b) While magnetizing current is flowing ✓ CORRECT','c) When particles are applied','d) Just prior to current reversal']},
      {key:'mt3',label:'3. Advantage of AC:',type:'mc',opts:['a) Readily available','b) Equipment lighter','c) Leaves part demagnetized','d) All of the above ✓ CORRECT']},
      {key:'mt4',label:'4. Readily detectable N/S poles — which field?',type:'mc',opts:['a) Circular','b) Longitudinal ✓ CORRECT','c) Transverse','d) Continuous']},
      {key:'mt5',label:'5. Reversing/diminishing field achieves:',type:'mc',opts:['a) Soaks in flux density','b) Helps find deep defects','c) Magnetizes the part','d) Removes residual field ✓ CORRECT']},
      {key:'mt6',label:'6. Ferromagnetic particles in oil suspension = ?',type:'mc',opts:['a) Oil and whiting','b) Oil suspension technique','c) Wet method ✓ CORRECT','d) Spray or dip method']},
      {key:'mt7',label:'7. Minimum white light intensity:',type:'mc',opts:['a) 100 Foot Candles (1000 Lx) ✓ CORRECT','b) 1000 FC (100 Lx)','c) 10 FC (10 Lx)','d) 100 Lx (1000 FC)']},
      {key:'mt8',label:'8. Black light (UV) minimum intensity:',type:'mc',opts:['a) 600 μW/cm²','b) 700 μW/cm²','c) 800 μW/cm² ✓ CORRECT','d) 1000 μW/cm²']},
      {key:'mt9',label:'9. Max ambient light for fluorescent MP inspection:',type:'mc',opts:['a) 2 Foot Candles ✓ CORRECT','b) 20 FC','c) 1 FC','d) 100 FC']},
      {key:'mt10',label:'10. AC yoke lifting force / DC yoke lifting force:',type:'mc',opts:['a) 10 kg / 40 kg','b) 2.5 kg / 20 kg','c) 3.5 kg / 30 kg','d) 4.5 kg / 18 kg ✓ CORRECT']},
    ]}
  ]
}

const DISCIPLINE_SCRIPTS = { qc:QC_SCRIPT, ei:EI_SCRIPT, coating:COATING_SCRIPT, ndt_mt:NDT_MAGNETIC }

// ─── Rating helper ────────────────────────────────────────────────────────────
function ratingColor(n) {
  if(!n||n===0) return 'var(--border2)'
  if(n>=8) return 'var(--green)'
  if(n>=6) return 'var(--blue)'
  if(n>=4) return 'var(--amber)'
  return 'var(--red)'
}

function RatingInput({ value, onChange, max=10 }) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:'4px',flexWrap:'wrap'}}>
      {Array.from({length:max},(_,i)=>i+1).map(n => {
        const active = value >= n
        const col = ratingColor(value)
        return (
          <button key={n} onClick={()=>onChange(n===value?0:n)}
            style={{width:'32px',height:'32px',borderRadius:'7px',border:`1.5px solid ${active?col:'var(--border2)'}`,background:active?col+'18':'var(--bg)',color:active?col:'var(--text3)',cursor:'pointer',fontSize:'12px',fontWeight:'700',transition:'all .1s'}}>
            {n}
          </button>
        )
      })}
      {value>0&&<span style={{fontSize:'14px',fontWeight:'800',color:ratingColor(value),marginLeft:'6px'}}>{value}/{max}</span>}
    </div>
  )
}

function SectionQuestions({ section, form, setField }) {
  return (
    <div>
      {section.fields.map(f => (
        <div key={f.key} style={{padding:'14px 0',borderBottom:'1px solid var(--border)'}}>
          <div style={{display:'flex',alignItems:'flex-start',gap:'16px'}}>
            <div style={{flex:1}}>
              <div style={{fontSize:'14px',fontWeight:'600',color:'var(--text)',marginBottom:'6px'}}>{f.label}</div>
              {f.hint && <div style={{fontSize:'12px',color:'var(--text3)',marginBottom:'8px',background:'var(--amber-l)',padding:'6px 10px',borderRadius:'6px',border:'1px solid var(--amber-m)'}}>{f.hint}</div>}
              {f.questions && f.questions.length > 0 && (
                <div style={{marginBottom:'10px'}}>
                  {f.questions.map((q,qi) => (
                    <div key={qi} style={{fontSize:'12.5px',color:'var(--text2)',marginBottom:'4px',paddingLeft:'12px',borderLeft:'2px solid var(--border2)',display:'flex',gap:'6px'}}>
                      <span style={{color:'var(--blue)',fontWeight:'600',flexShrink:0}}>{qi+1}.</span>
                      <span>{q}</span>
                    </div>
                  ))}
                </div>
              )}
              {f.type==='rating'&&<RatingInput value={form[f.key]||0} onChange={v=>setField(f.key,v)}/>}
              {f.type==='rating10'&&<RatingInput value={form[f.key]||0} onChange={v=>setField(f.key,v)} max={10}/>}
              {f.type==='rating5'&&<RatingInput value={form[f.key]||0} onChange={v=>setField(f.key,v)} max={5}/>}
              {f.type==='bool'&&(
                <div style={{display:'flex',gap:'7px',marginTop:'6px'}}>
                  {[true,false].map(v=>(
                    <button key={String(v)} onClick={()=>setField(f.key,v)}
                      style={{padding:'7px 18px',borderRadius:'8px',border:`1px solid ${form[f.key]===v?(v?'var(--green)':'var(--red)'):'var(--border2)'}`,background:form[f.key]===v?(v?'var(--green-l)':'var(--red-l)'):'var(--bg)',color:form[f.key]===v?(v?'var(--green)':'var(--red)'):'var(--text3)',cursor:'pointer',fontSize:'13px',fontWeight:'600',display:'flex',alignItems:'center',gap:'5px'}}>
                      {v?<CheckCircle size={13}/>:<XCircle size={13}/>}{v?'Yes':'No'}
                    </button>
                  ))}
                </div>
              )}
              {f.type==='text'&&(
                <input type="text" value={form[f.key]||''} onChange={e=>setField(f.key,e.target.value)}
                  style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'7px',padding:'8px 12px',color:'var(--text)',fontSize:'13.5px',outline:'none',minWidth:'280px',marginTop:'6px',transition:'border-color .15s'}}
                  onFocus={e=>e.target.style.borderColor='var(--blue)'}
                  onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
              )}
              {f.type==='textarea'&&(
                <textarea value={form[f.key]||''} onChange={e=>setField(f.key,e.target.value)} rows={2}
                  style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'7px',padding:'8px 12px',color:'var(--text)',fontSize:'13.5px',outline:'none',width:'100%',resize:'vertical',boxSizing:'border-box',marginTop:'6px',transition:'border-color .15s'}}
                  onFocus={e=>e.target.style.borderColor='var(--blue)'}
                  onBlur={e=>e.target.style.borderColor='var(--border2)'}/>
              )}
              {f.type==='select'&&(
                <select value={form[f.key]||''} onChange={e=>setField(f.key,e.target.value)}
                  style={{background:'var(--bg)',border:'1px solid var(--border2)',borderRadius:'7px',padding:'8px 12px',color:'var(--text)',fontSize:'13.5px',outline:'none',marginTop:'6px'}}>
                  {f.opts.map(o=><option key={o} value={o}>{o||'Select…'}</option>)}
                </select>
              )}
              {f.type==='mc'&&(
                <div style={{marginTop:'6px',display:'flex',flexDirection:'column',gap:'5px'}}>
                  {f.opts.map((opt,oi)=>(
                    <label key={oi} style={{display:'flex',alignItems:'center',gap:'9px',fontSize:'13px',cursor:'pointer',padding:'6px 10px',borderRadius:'7px',background:form[f.key]===oi?'var(--blue-l)':'transparent',border:`1px solid ${form[f.key]===oi?'var(--blue-m)':'transparent'}`,transition:'all .1s'}}>
                      <input type="radio" name={f.key} checked={form[f.key]===oi} onChange={()=>setField(f.key,oi)} style={{accentColor:'var(--blue)'}}/>
                      <span style={{color:opt.includes('✓')?'var(--green)':form[f.key]===oi?'var(--blue)':'var(--text2)',fontWeight:opt.includes('✓')?'600':'400'}}>{opt}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function TechnicalScreening() {
  const { id } = useParams()
  const { currentUser } = useAuth()
  const { log } = useAudit()

  const [candidates, setCandidates] = useState([])
  const [selectedId, setSelectedId] = useState(id||'')
  const [candidate, setCandidate] = useState(null)
  const [form, setForm] = useState({})
  const [existingId, setExistingId] = useState(null)
  const [activeScript, setActiveScript] = useState('qc')
  const [activeSection, setActiveSection] = useState(null)
  const [search, setSearch] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showScriptRef, setShowScriptRef] = useState(false)

  useEffect(() => {
    const r = db.candidates.search('',{},{field:'lastName',dir:'asc'},1,200)
    if(r?.then) r.then(res=>setCandidates(res.data||[]))
    else if(r?.data) setCandidates(r.data)
  },[])

  useEffect(()=>{
    if(!selectedId) return
    const load = async () => {
      try {
        const c = await db.candidates.getById(selectedId)
        setCandidate(c)
        const scr = await db.screenings.getByCandidateId(selectedId)
        const latest = scr?.[0]
        if(latest){setForm(latest);setExistingId(latest.id)}
        else{setForm({});setExistingId(null)}
      } catch(e){console.error(e)}
    }
    load()
  },[selectedId])

  const setField = (k,v) => setForm(p=>({...p,[k]:v}))
  const script = DISCIPLINE_SCRIPTS[activeScript]
  const currentSection = activeSection || (script?.sections?.[0]?.id)

  const calcScore = () => {
    const ratingKeys = Object.values(form).filter(v=>typeof v==='number'&&v>0)
    return ratingKeys.length ? (ratingKeys.reduce((a,b)=>a+b,0)/ratingKeys.length).toFixed(1) : null
  }
  const score = calcScore()

  const handleSave = async () => {
    setSaving(true)
    try {
      const data={...form,candidateId:selectedId,candidate_id:selectedId,overallScore:score,screenedBy:currentUser.id,screened_by:currentUser.id,screenedByName:currentUser.name,created_at:form.created_at||new Date().toISOString()}
      await db.screenings.upsert(data)
      await db.candidates.update(selectedId,{technicalScreening:'Completed'})
      log('SCREENING_SAVED',`Screened ${selectedId}`,currentUser.id,currentUser.name)
      setSaved(true); setTimeout(()=>setSaved(false),3000)
    } catch(e){console.error(e)}
    finally{setSaving(false)}
  }

  const filtered = candidates.filter(c=>!c.deleted&&(!search||`${c.firstName} ${c.lastName} ${c.position||''}`.toLowerCase().includes(search.toLowerCase())))

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Technical Screening</h1>
          {candidate&&<p className="page-subtitle">{candidate.firstName} {candidate.lastName} · {candidate.position||'No position'}</p>}
        </div>
        <div className="header-actions">
          {saved&&<span style={{color:'var(--green)',fontWeight:'600',fontSize:'13.5px',display:'flex',alignItems:'center',gap:'5px'}}><CheckCircle size={15}/>Saved</span>}
          {selectedId&&score&&<div style={{background:'var(--blue-l)',border:'1px solid var(--blue-m)',borderRadius:'var(--r-md)',padding:'7px 16px',fontSize:'14px',fontWeight:'700',color:'var(--blue)'}}>Score: {score}/10</div>}
          {selectedId&&<button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Saving…</>:<><Save size={14}/>Save</>}</button>}
        </div>
      </div>

      <div className="screening-layout">
        {/* Candidate picker */}
        <div className="screening-sidebar">
          <div style={{marginBottom:'10px'}}>
            <div className="search-wrap">
              <span className="search-icon"><Search size={14}/></span>
              <input className="search-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search candidates…" style={{fontSize:'13px'}}/>
            </div>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'3px'}}>
            {filtered.map(c=>{
              const isAvail=c.availableYesNo==='Yes'||c.availableYesNo===true
              return (
                <div key={c.id} className={`picker-item ${c.id===selectedId?'active':''}`} onClick={()=>setSelectedId(c.id)}>
                  <div className="picker-avatar">{(c.firstName?.[0]||'?')+(c.lastName?.[0]||'')}</div>
                  <div style={{flex:1,overflow:'hidden'}}>
                    <div style={{fontWeight:'600',fontSize:'13px',color:'var(--text)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.firstName} {c.lastName}</div>
                    <div style={{fontSize:'11px',color:'var(--text3)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.position||'No position'}</div>
                    <div style={{display:'flex',gap:'6px',marginTop:'2px'}}>
                      {isAvail&&<span style={{fontSize:'10px',color:'var(--green)',fontWeight:'600'}}>● Available</span>}
                      {c.technicalScreening==='Completed'&&<span style={{fontSize:'10px',color:'var(--blue)',fontWeight:'600'}}>✓ Screened</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Main form */}
        <div className="screening-main">
          {!selectedId ? (
            <div className="empty-state" style={{padding:'80px'}}>
              <User size={44} style={{margin:'0 auto 14px',color:'var(--text4)'}}/>
              <div className="empty-title">Select a candidate</div>
              <div className="empty-sub">Choose from the list to begin screening</div>
            </div>
          ) : (
            <>
              {/* Candidate header */}
              {candidate&&(
                <div className="screening-header">
                  <div className="profile-avatar sm">{(candidate.firstName?.[0]||'?')+(candidate.lastName?.[0]||'')}</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:'800',fontSize:'17px',color:'var(--text)',marginBottom:'3px'}}>{candidate.firstName} {candidate.lastName}</div>
                    <div style={{color:'var(--text3)',fontSize:'12.5px',display:'flex',gap:'12px',flexWrap:'wrap'}}>
                      {candidate.position&&<span>{candidate.position}</span>}
                      {candidate.location&&<span style={{display:'flex',alignItems:'center',gap:'3px'}}><MapPin size={11}/>{candidate.location}</span>}
                      {candidate.phone&&<span style={{display:'flex',alignItems:'center',gap:'3px'}}><Phone size={11}/>{candidate.phone}</span>}
                    </div>
                  </div>
                  {existingId&&<span style={{background:'var(--amber-l)',color:'var(--amber)',padding:'4px 12px',borderRadius:'20px',fontSize:'11px',fontWeight:'700',border:'1px solid var(--amber-m)'}}>Updating existing</span>}
                </div>
              )}

              {/* Discipline selector */}
              <div style={{padding:'16px 22px',borderBottom:'1px solid var(--border)',background:'var(--surface2)'}}>
                <div style={{fontSize:'11px',fontWeight:'800',color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.6px',marginBottom:'10px'}}>Screening Script / Discipline</div>
                <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                  {Object.values(DISCIPLINE_SCRIPTS).map(s=>(
                    <button key={s.id} onClick={()=>{setActiveScript(s.id);setActiveSection(null)}}
                      style={{padding:'7px 16px',borderRadius:'9px',border:`1px solid ${activeScript===s.id?s.color:'var(--border2)'}`,background:activeScript===s.id?s.color+'15':'var(--bg)',color:activeScript===s.id?s.color:'var(--text2)',cursor:'pointer',fontSize:'13px',fontWeight:activeScript===s.id?'700':'500',display:'flex',alignItems:'center',gap:'6px',transition:'all .15s'}}>
                      <BookOpen size={13}/>{s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Script intro */}
              {script?.intro&&(
                <div style={{padding:'14px 22px',borderBottom:'1px solid var(--border)',background:script.color+'08'}}>
                  <button onClick={()=>setShowScriptRef(!showScriptRef)} style={{display:'flex',alignItems:'center',gap:'7px',background:'none',border:'none',cursor:'pointer',color:script.color,fontWeight:'700',fontSize:'13px'}}>
                    <MessageSquare size={14}/> Script Reference {showScriptRef?<ChevronUp size={13}/>:<ChevronDown size={13}/>}
                  </button>
                  {showScriptRef&&<div style={{marginTop:'10px',fontSize:'12.5px',color:'var(--text2)',whiteSpace:'pre-wrap',lineHeight:'1.7',background:'var(--surface)',padding:'12px',borderRadius:'8px',border:'1px solid var(--border)'}}>{script.intro}</div>}
                </div>
              )}

              {/* Section tabs */}
              {script&&(
                <div className="tab-bar" style={{padding:'0 22px'}}>
                  {script.sections.map(s=>(
                    <button key={s.id} className={`tab-btn ${(currentSection===s.id)?'active':''}`} onClick={()=>setActiveSection(s.id)}>{s.label}</button>
                  ))}
                </div>
              )}

              {/* Questions */}
              <div style={{padding:'20px 24px'}}>
                {script?.sections.filter(s=>s.id===currentSection).map(section=>(
                  <SectionQuestions key={section.id} section={section} form={form} setField={setField}/>
                ))}
              </div>

              {/* Footer */}
              <div style={{padding:'14px 22px',borderTop:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',background:'var(--surface2)'}}>
                <span style={{fontSize:'12.5px',color:'var(--text3)'}}>{existingId?'Updating existing screening':'New screening record'} · {script?.label}</span>
                <div style={{display:'flex',gap:'10px',alignItems:'center'}}>
                  {score&&<span style={{fontWeight:'800',color:ratingColor(parseFloat(score)),fontSize:'15px'}}>Avg: {score}/10</span>}
                  <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    {saving?<><span className="spinner" style={{borderColor:'rgba(255,255,255,.3)',borderTopColor:'#fff'}}/>Saving…</>:<><Save size={14}/>Save Screening</>}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
