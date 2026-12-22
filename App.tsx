import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, AppState, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import * as Haptics from 'expo-haptics';
import MapPreview from './src/MapPreview';
import { defaults, DEFAULT_MESSAGE, MAX_CONTACTS, MAX_MESSAGE, emergencyMessage, mapEmbedUrl, mapsLink, normalizePhone, recordActivity, removeContact, validateContact, validateMessage, whatsappLink, type Contact, type Preferences, type Snapshot } from './src/domain';
import { isBrowser, loadPreferences, savePreferences } from './src/storage';
import { Button, Card, IconBox, Pill, SmallAction, ThemeContext, Txt, light, dark, useTheme, type IconName } from './src/ui';

type Tab = 'Home'|'Contacts'|'Activity'|'Settings';
type Prepared = { demo:boolean; contact:Contact|null; message:string; location:Snapshot|null; note:string };
const tabs:{name:Tab;icon:IconName;active:IconName}[]=[
  {name:'Home',icon:'home-outline',active:'home'},
  {name:'Contacts',icon:'people-outline',active:'people'},
  {name:'Activity',icon:'time-outline',active:'time'},
  {name:'Settings',icon:'settings-outline',active:'settings'},
];
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,9);}
function timeout<T>(promise:Promise<T>,ms:number):Promise<T>{
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Timed out')),ms);promise.then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});});
}
function buzz(){if(!isBrowser)void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(()=>{});}

function Brand({demo}:{demo?:boolean}){
  const t=useTheme();return <View style={s.header}>
    <View style={s.row}><View style={[s.brandMark,{backgroundColor:t.primary}]}><Ionicons name="shield-checkmark" color={t.onPrimary} size={25}/></View>
      <View><Text style={{fontSize:23,fontWeight:'800',letterSpacing:-.8,color:t.text}}>SafeNest</Text><Txt kind="caption">Personal safety</Txt></View>
    </View>{demo!==undefined&&<Pill name={demo?'Practice mode':'Live mode'} icon={demo?'flask-outline':'radio-button-on-outline'} tone={demo?'primary':'danger'}/>}
  </View>;
}
function Section({title,caption}:{title:string;caption:string}){return <View style={{gap:4}}><Txt kind="headline">{title}</Txt><Txt>{caption}</Txt></View>;}
function Sheet({visible,onClose,children}:{visible:boolean;onClose:()=>void;children:React.ReactNode}){
  const t=useTheme();return <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={s.overlay}>
      <View style={[s.sheet,{backgroundColor:t.surface}]}>
        <View style={[s.handle,{backgroundColor:t.border}]}/>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.sheetContent}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
function LocationPreview({snapshot,demo,note}:{snapshot:Snapshot|null;demo:boolean;note:string}){
  const t=useTheme();const [mapOpen,setMapOpen]=useState(false);
  const uri=snapshot?mapEmbedUrl(snapshot.latitude,snapshot.longitude):null;
  const isDark=t.bg===dark.bg;
  async function openMaps(){
    if(!snapshot)return;
    try{await Linking.openURL(mapsLink(snapshot.latitude,snapshot.longitude));}
    catch{Alert.alert('Map unavailable','You can still copy the coordinates from this preview.');}
  }
  return <View style={{gap:10}}>
    <View style={[s.locationBox,{backgroundColor:t.primarySoft}]}>
      <View style={s.row}><Ionicons name={snapshot?'location':'location-outline'} color={t.primary} size={23}/><View style={{flex:1,gap:4}}>
        <Txt kind="title">{snapshot?'Location snapshot':demo?'Practice location':'Location unavailable'}</Txt><Txt kind="caption">{snapshot?new Date(snapshot.timestamp).toLocaleString():'No coordinates collected'}</Txt>
      </View></View>
      {snapshot&&<><Text selectable style={{fontSize:16,fontWeight:'700',color:t.text}}>{snapshot.latitude.toFixed(5)}°, {snapshot.longitude.toFixed(5)}°</Text><Txt kind="caption">Estimated accuracy: {snapshot.accuracy!==null?'±'+Math.round(snapshot.accuracy)+' m':'unavailable'}</Txt></>}
      <Txt kind="caption">{note}</Txt>
    </View>
    {snapshot&&!demo&&<>
      {uri&&!mapOpen&&<><Txt kind="caption">Loading the map shares the snapshot coordinates with OpenStreetMap.</Txt><Button tone="outline" icon="map-outline" onPress={()=>setMapOpen(true)}>Load map preview</Button></>}
      {uri&&mapOpen&&<MapPreview uri={uri} dark={isDark}/>}
      <Button tone="outline" icon="open-outline" onPress={()=>void openMaps()}>Open snapshot in Google Maps</Button>
    </>}
  </View>;
}
function Onboarding({onFinish}:{onFinish:()=>void}){
  const t=useTheme();return <ScrollView contentContainerStyle={{padding:24,gap:20,flexGrow:1,justifyContent:'center'}}>
    <View style={[s.onboardMark,{backgroundColor:t.primarySoft}]}><View style={[s.onboardInner,{backgroundColor:t.primary}]}><Ionicons name="shield-checkmark" color={t.onPrimary} size={70}/></View></View>
    <View style={{gap:9}}><Txt kind="headline" style={{fontSize:36,lineHeight:42}}>A safer way to reach out.</Txt><Txt>SafeNest helps you prepare a location-based alert to a person you trust.</Txt></View>
    <Card>
      {([{icon:'people-outline',title:'Choose a trusted contact',text:'Manage contacts on your device.'},{icon:'location-outline',title:'Share a location snapshot',text:'GPS is only requested when you choose.'},{icon:'flask-outline',title:'Practise safely first',text:'No real messages or GPS in practice mode.'}] as {icon:IconName;title:string;text:string}[]).map(item=><View key={item.title} style={s.row}><IconBox name={item.icon}/><View style={{flex:1,gap:3}}><Txt kind="title">{item.title}</Txt><Txt kind="caption">{item.text}</Txt></View></View>)}
    </Card>
    <Button icon="arrow-forward" onPress={onFinish}>Get started in practice mode</Button>
    <Txt kind="caption" style={{textAlign:'center'}}>SafeNest is a student safety companion, not an emergency dispatch service.</Txt>
  </ScrollView>;
}
function AppContent(){
  const [prefs,setPrefs]=useState<Preferences>(defaults);
  const [loaded,setLoaded]=useState(false);
  const [storageError,setStorageError]=useState('');
  const [canPersist,setCanPersist]=useState(false);
  const queue=useRef(Promise.resolve());
  const [tab,setTab]=useState<Tab>('Home');
  const [editing,setEditing]=useState<string|null>(null);
  const [formOpen,setFormOpen]=useState(false);
  const [name,setName]=useState(''),[phone,setPhone]=useState(''),[formError,setFormError]=useState('');
  const [messageOpen,setMessageOpen]=useState(false),[messageDraft,setMessageDraft]=useState(''),[messageError,setMessageError]=useState('');
  const [countdown,setCountdown]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [prepared,setPrepared]=useState<Prepared|null>(null);
  const [sharing,setSharing]=useState(false);
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [locationNote,setLocationNote]=useState('Not checked');
  const [locationOpen,setLocationOpen]=useState(false);
  const [confirmation,setConfirmation]=useState<{title:string;body:string;label:string;action:()=>void;destructive?:boolean}|null>(null);
  const pending=useRef<{demo:boolean;contact:Contact|null;message:string}|null>(null);
  const pulse=useRef(new Animated.Value(1)).current;
  const t=prefs.dark?dark:light;
  const primary=prefs.contacts.find(c=>c.id===prefs.primaryId)??null;
  useEffect(()=>{
    let active=true;
    loadPreferences().then(p=>{if(active){setPrefs(p);setCanPersist(true);}}).catch(()=>{if(active)setStorageError('Secure settings could not be loaded. Changes are temporary; restart to try again.');}).finally(()=>{if(active)setLoaded(true);});
    return()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(!loaded||!canPersist)return;
    queue.current=queue.current.then(()=>savePreferences(prefs)).then(()=>setStorageError('')).catch(()=>setStorageError('Storage write failed. Changes may not survive a restart.'));
  },[prefs,loaded,canPersist]);
  // Cancel an uncompleted countdown rather than auto-prepare when returning from background.
  useEffect(()=>{
    const listener=AppState.addEventListener('change',state=>{if(state!=='active'){pending.current=null;setCountdown(null);}});
    return()=>listener.remove();
  },[]);
  useEffect(()=>{
    if(countdown===null)return;
    if(countdown===0){const request=pending.current;pending.current=null;setCountdown(null);if(request)void prepareAlert(request);return;}
    const timer=setTimeout(()=>setCountdown(n=>n===null?null:n-1),1000);
    return()=>clearTimeout(timer);
    // prepareAlert consumes the frozen request, never current contact or custom text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[countdown]);

  function log(label:string,detail:string,demo:boolean){setPrefs(p=>recordActivity(p,{id:uid(),date:new Date().toISOString(),label,detail,demo}));}
  function start(){
    if(busy||countdown!==null||sharing)return;
    if(!prefs.demo&&(!primary||!canPersist)){setTab('Contacts');Alert.alert('Trusted contact needed','Add a contact and confirm secure storage is available before a live alert.');return;}
    pending.current={demo:prefs.demo,contact:primary,message:prefs.message};buzz();setCountdown(5);
  }
  function cancel(){pending.current=null;setCountdown(null);}
  async function capture():Promise<{location:Snapshot|null;note:string}>{
    try{
      const permission=await Location.requestForegroundPermissionsAsync();
      if(permission.status!=='granted')return {location:null,note:'Location permission denied. You can still share a message without coordinates.'};
      if(!await Location.hasServicesEnabledAsync())return {location:null,note:'Location services are off. Enable them in device settings.'};
      const loc=await timeout(Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High}),15000);
      const data={latitude:loc.coords.latitude,longitude:loc.coords.longitude,accuracy:loc.coords.accuracy,timestamp:loc.timestamp};
      mapsLink(data.latitude,data.longitude); // validate coordinate ranges
      return {location:data,note:'GPS fix captured. This is a location snapshot, not live tracking.'};
    }catch{return {location:null,note:'Could not get GPS in time. Try again or prepare an alert without a location.'};}
  }
  async function prepareAlert(req:{demo:boolean;contact:Contact|null;message:string}){
    setBusy(true);
    try{
      if(req.demo){setPrepared({...req,message:'PRACTICE ONLY\n\n'+req.message+'\n\nNo real location or message will be shared.',location:null,note:'Practice mode: GPS was not accessed.'});log('Practice alert prepared','No contact called or messaged.',true);return;}
      const result=await capture();
      setSnapshot(result.location);setLocationNote(result.note);
      const link=result.location?mapsLink(result.location.latitude,result.location.longitude):undefined;
      setPrepared({...req,...result,message:emergencyMessage(link,req.message)});
      log('Alert prepared',link?'GPS snapshot included.':'No GPS snapshot available.',false);
    }finally{setBusy(false);}
  }
  async function checkGPS(){
    if(prefs.demo||isBrowser){setLocationOpen(true);return;}
    if(busy)return;
    setBusy(true);setSnapshot(null);setLocationNote('Checking GPS permission and current position…');
    try{const result=await capture();setSnapshot(result.location);setLocationNote(result.note);setLocationOpen(true);}
    finally{setBusy(false);}
  }
  async function share(channel:'sms'|'whatsapp'){
    if(!prepared||prepared.demo||!prepared.contact||sharing||prefs.demo||isBrowser)return;
    setSharing(true);
    try{
      if(channel==='sms'){
        if(!await SMS.isAvailableAsync())throw new Error('SMS unavailable');
        const result=await SMS.sendSMSAsync([prepared.contact.phone],prepared.message);
        const status=result.result==='sent'?'SMS app reported sent':result.result==='cancelled'?'SMS composer cancelled':'SMS outcome unknown';
        log(status,'Delivery and response are not verified.',false);
        Alert.alert(status,'SafeNest cannot confirm receipt.');
      }else{await Linking.openURL(whatsappLink(prepared.contact.phone,prepared.message));log('WhatsApp opened','You must tap Send. Delivery is not verified.',false);}
    }catch{Alert.alert('Sharing app unavailable','Try another sharing method or contact your trusted person directly.');}
    finally{setSharing(false);}
  }
  async function call(){
    if(!primary){setTab('Contacts');return;}
    if(prefs.demo||isBrowser){log('Practice call','No phone app opened.',true);setConfirmation({title:'Practice call',body:'No phone app was opened and no real call was started.',label:'Done',action:()=>{}});return;}
    try{await Linking.openURL('tel:'+primary.phone);log('Phone app opened','Call completion is not verified.',false);}catch{Alert.alert('Dialer unavailable','Use your phone app to make the call.');}
  }
  function toggleDemo(value:boolean){
    if(value){setPrefs(p=>({...p,demo:true}));setSnapshot(null);setLocationNote('Not checked');return;}
    if(isBrowser||!canPersist){Alert.alert('Live mode unavailable','Use the native app with working secure storage.');return;}
    Alert.alert('Enable live mode?','SafeNest may request GPS and open real communication apps. You must confirm sending or calling.',[{text:'Cancel',style:'cancel'},{text:'Enable',onPress:()=>setPrefs(p=>({...p,demo:false}))}]);
  }
  function showContact(c?:Contact){if(!c&&prefs.contacts.length>=MAX_CONTACTS){Alert.alert('Contact limit','You can save up to six trusted contacts.');return;}setEditing(c?.id??null);setName(c?.name??'');setPhone(c?.phone??'+91 ');setFormError('');setFormOpen(true);}
  function saveContact(){
    const error=validateContact(name,phone);if(error){setFormError(error);return;}
    const normalized=normalizePhone(phone)!;
    if(prefs.contacts.some(c=>c.phone===normalized&&c.id!==editing)){setFormError('This number is already saved.');return;}
    const c={id:editing??uid(),name:name.trim(),phone:normalized};
    setPrefs(p=>({...p,contacts:editing?p.contacts.map(item=>item.id===editing?c:item):[...p.contacts,c],primaryId:p.primaryId??c.id}));setFormOpen(false);
  }
  function deleteContact(c:Contact){setConfirmation({title:'Remove contact?',body:c.name+' will be removed.',label:'Remove',destructive:true,action:()=>setPrefs(p=>removeContact(p,c.id))});}
  function openMessage(){setMessageDraft(prefs.message);setMessageError('');setMessageOpen(true);}
  function saveMessage(){const e=validateMessage(messageDraft);if(e){setMessageError(e);return;}setPrefs(p=>({...p,message:messageDraft.trim()}));setMessageOpen(false);}
  const fieldStyle=[s.field,{color:t.text,borderColor:t.border,backgroundColor:t.bg}];
  if(!loaded)return <View style={[s.loading,{backgroundColor:t.bg}]}><ActivityIndicator size="large" color={t.primary}/></View>;
  return <ThemeContext.Provider value={t}><SafeAreaView style={[s.shell,{backgroundColor:t.bg}]} edges={['top','bottom']}><StatusBar style={prefs.dark?'light':'dark'}/>
    {!prefs.onboarded?<Onboarding onFinish={()=>setPrefs(p=>({...p,onboarded:true,demo:true}))}/>:<>
    <Brand demo={prefs.demo}/>
    {storageError!==''&&<View style={[s.banner,{backgroundColor:t.dangerSoft}]}><Txt kind="caption" color={t.danger}>{storageError}</Txt></View>}
    <ScrollView key={tab} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {tab==='Home'&&<>
        <Section title="Reach out when it matters." caption="Prepare a message, review your location and contact someone you trust."/>
        <Card style={{gap:12,padding:19}}>
          <View style={[s.row,{justifyContent:'space-between'}]}><View style={s.row}><Ionicons name="shield-outline" color={t.danger} size={19}/><Txt kind="label" color={t.text}>SOS ALERT</Txt></View><Pill name="5 sec cancel window" icon="timer-outline" tone="danger"/></View>
          <View style={s.hero}>
            <Animated.View style={{transform:[{scale:pulse}]}}><Pressable accessibilityRole="button" accessibilityLabel="Prepare SOS alert" disabled={busy}
              onPressIn={()=>Animated.spring(pulse,{toValue:.95,useNativeDriver:!isBrowser}).start()}
              onPressOut={()=>Animated.spring(pulse,{toValue:1,useNativeDriver:!isBrowser}).start()} onPress={start}
              style={[s.sosOuter,{backgroundColor:t.dangerSoft}]}>
              <View style={[s.sosMiddle,{borderColor:t.danger}]}><View style={[s.sosInner,{backgroundColor:t.danger}]}>
                {busy?<ActivityIndicator color={t.onDanger} size="large"/>:<><Ionicons name="alert-circle-outline" size={29} color={t.onDanger}/><Text style={[s.sosText,{color:t.onDanger}]}>SOS</Text><Text style={{fontSize:12,fontWeight:'700',color:t.onDanger}}>Prepare alert</Text></>}
              </View></View>
            </Pressable></Animated.View>
            <Txt kind="caption" style={{textAlign:'center'}}>{busy?'Preparing…':'Review before sending · Nothing is sent automatically'}</Txt>
          </View>
        </Card>
        <Card><View style={s.row}><IconBox name="location-outline"/><View style={{flex:1,gap:3}}><Txt kind="title">Location check</Txt><Txt kind="caption">{prefs.demo?'Practice only':snapshot?'Captured '+new Date(snapshot.timestamp).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):locationNote}</Txt></View><SmallAction icon="navigate-outline" label={prefs.demo?'Preview location':'Check GPS'} disabled={busy} onPress={()=>void checkGPS()}/></View></Card>
        <Card><View style={s.row}><IconBox name="person-outline"/><View style={{flex:1,gap:3}}><Txt kind="title">{primary?.name??'Add your trusted contact'}</Txt><Txt kind="caption">{primary?.phone??'Choose someone who can help'}</Txt></View><SmallAction label={primary?'Quick call':'Add contact'} icon={primary?'call-outline':'add'} onPress={()=>primary?void call():showContact()}/></View>{primary&&<Pill name="Primary contact" icon="checkmark-circle-outline"/>}</Card>
        <View style={[s.info,{backgroundColor:t.primarySoft}]}><Ionicons name="information-circle-outline" color={t.primary} size={21}/><View style={{flex:1}}><Txt kind="title">{prefs.demo?'Practice mode is on':'Review and send yourself'}</Txt><Txt kind="caption">{prefs.demo?'No location or real communication is used in practice.':'SafeNest cannot verify recipients, delivery or response.'}</Txt></View></View>
      </>}
      {tab==='Contacts'&&<>
        <Section title="People you trust" caption="Manage who receives your alert. Choose one primary contact."/>
        <Button icon="person-add-outline" onPress={()=>showContact()} disabled={prefs.contacts.length>=MAX_CONTACTS}>Add trusted contact</Button>
        <View style={s.between}><Txt kind="label">CONTACTS · {prefs.contacts.length}/{MAX_CONTACTS}</Txt><Pill name={isBrowser?'Session only':!canPersist||storageError?'Storage warning':'Secure storage'} icon={isBrowser?'desktop-outline':'lock-closed-outline'}/></View>
        {prefs.contacts.length===0&&<Card><IconBox name="people-outline"/><Txt kind="heading">Start with one person</Txt><Txt>Add a friend, family member or hostel warden who has agreed to be your trusted contact.</Txt></Card>}
        {prefs.contacts.map(c=><Card key={c.id}><View style={s.row}><View style={[s.avatar,{backgroundColor:t.primarySoft}]}><Txt kind="heading" color={t.primary}>{c.name.slice(0,1).toUpperCase()}</Txt></View><View style={{flex:1,gap:4}}><Txt kind="title">{c.name}</Txt><Txt>{c.phone}</Txt>{c.id===prefs.primaryId&&<Pill name="Primary" icon="checkmark-circle-outline"/>}</View></View><View style={s.between}><Pressable accessibilityRole="button" disabled={c.id===prefs.primaryId} onPress={()=>setPrefs(p=>({...p,primaryId:c.id}))}><Txt kind="title" color={c.id===prefs.primaryId?t.muted:t.primary}>{c.id===prefs.primaryId?'Selected':'Set as primary'}</Txt></Pressable><View style={s.row}><SmallAction label={'Edit '+c.name} icon="pencil-outline" onPress={()=>showContact(c)}/><SmallAction label={'Remove '+c.name} icon="trash-outline" onPress={()=>deleteContact(c)}/></View></View></Card>)}
        <Txt kind="caption">{isBrowser?'Preview contacts disappear when you reload the browser. Real contact storage is available on Android and iOS.':'Contacts and custom text use the native encrypted key-value store.'}</Txt>
      </>}
      {tab==='Activity'&&<>
        <Section title="Your activity" caption="Review local alert preparation and practice events. Delivery is not tracked."/>
        <View style={s.between}><Txt kind="label">LATEST EVENTS</Txt><Txt kind="caption">{prefs.activity.length} recorded</Txt></View>
        {prefs.activity.length===0?<Card><IconBox name="time-outline"/><Txt kind="heading">No activity yet</Txt><Txt>Try a practice alert from Home to see how it works.</Txt></Card>:prefs.activity.map(a=><Card key={a.id}><View style={s.row}><IconBox name={a.demo?'flask-outline':'chatbubble-outline'} tone={a.demo?'primary':'danger'}/><View style={{flex:1,gap:4}}><Txt kind="title">{a.label}</Txt><Txt kind="caption">{a.detail}</Txt><Txt kind="caption">{new Date(a.date).toLocaleString()} · {a.demo?'Practice':'Live'}</Txt></View></View></Card>)}
        {prefs.activity.length>0&&<Button tone="outline" icon="trash-outline" onPress={()=>setConfirmation({title:'Clear activity?',body:'Local history will be removed.',label:'Clear',destructive:true,action:()=>setPrefs(p=>({...p,activity:[]}))})}>Clear activity</Button>}
      </>}
      {tab==='Settings'&&<>
        <Section title="Make it yours" caption="Manage alert preferences and privacy."/>
        <Card><View style={s.row}><IconBox name="flask-outline"/><View style={{flex:1,gap:3}}><Txt kind="title">Practice mode</Txt><Txt kind="caption">{isBrowser?'Browser preview is practice only.':'Enable live mode only with a consenting contact.'}</Txt></View><Switch accessibilityLabel="Practice mode" value={prefs.demo} disabled={isBrowser||busy||!canPersist} onValueChange={toggleDemo} trackColor={{false:t.border,true:t.primary}}/></View><View style={[s.divider,{backgroundColor:t.border}]}/><View style={s.row}><IconBox name="moon-outline"/><View style={{flex:1,gap:3}}><Txt kind="title">Dark appearance</Txt><Txt kind="caption">Comfortable viewing in low light.</Txt></View><Switch accessibilityLabel="Dark appearance" value={prefs.dark} onValueChange={value=>setPrefs(p=>({...p,dark:value}))} trackColor={{false:t.border,true:t.primary}}/></View></Card>
        <Card><View style={s.row}><IconBox name="chatbubble-ellipses-outline"/><View style={{flex:1,gap:3}}><Txt kind="title">Emergency message</Txt><Txt kind="caption">Location is appended automatically when available.</Txt></View><SmallAction label="Edit message" icon="pencil-outline" onPress={openMessage}/></View><View style={[s.messageBox,{backgroundColor:t.bg,borderColor:t.border}]}><Txt>{prefs.message}</Txt></View></Card>
        <Card><View style={s.row}><IconBox name="lock-closed-outline"/><Txt kind="heading">Privacy</Txt></View><Txt>{isBrowser?'In this browser preview, contacts and message text are held in memory only.':'Contacts and custom messages are encrypted at rest with Expo SecureStore.'} Activity labels and appearance settings are stored separately without coordinates or contact details.</Txt><Txt>Live mode must be enabled again each launch. GPS is captured only on request. Opening the optional map uses third-party online services.</Txt></Card>
        <Card><Txt kind="title">SafeNest · 2.0</Txt><Txt kind="caption">Educational mobile safety companion. Not an emergency dispatch or continuous location-monitoring service.</Txt></Card>
      </>}
    </ScrollView>
    <View style={[s.nav,{backgroundColor:t.nav,borderColor:t.border}]}>{tabs.map(item=><Pressable key={item.name} accessibilityRole="tab" accessibilityState={{selected:item.name===tab}} onPress={()=>setTab(item.name)} style={[s.navItem,{backgroundColor:item.name===tab?t.primarySoft:'transparent'}]}><Ionicons name={item.name===tab?item.active:item.icon} size={22} color={item.name===tab?t.primary:t.muted}/><Text style={{fontSize:11,fontWeight:'700',color:item.name===tab?t.primary:t.muted}}>{item.name}</Text></Pressable>)}</View>
    </>}
    <Sheet visible={confirmation!==null} onClose={()=>setConfirmation(null)}>
      <Txt kind="heading">{confirmation?.title}</Txt><Txt>{confirmation?.body}</Txt>
      <Button tone={confirmation?.destructive?'danger':'primary'} onPress={()=>{const action=confirmation?.action;setConfirmation(null);action?.();}}>{confirmation?.label??'Done'}</Button>
      {confirmation?.destructive&&<Button tone="outline" onPress={()=>setConfirmation(null)}>Cancel</Button>}
    </Sheet>
    <Sheet visible={formOpen} onClose={()=>setFormOpen(false)}>
      <Txt kind="heading">{editing?'Edit trusted contact':'Add trusted contact'}</Txt>
      <Txt kind="label">NAME</Txt><TextInput accessibilityLabel="Contact name" style={fieldStyle} value={name} onChangeText={setName} maxLength={40} placeholder="e.g. Hostel warden" placeholderTextColor={t.muted}/>
      <Txt kind="label">INTERNATIONAL PHONE</Txt><TextInput accessibilityLabel="Phone number" style={fieldStyle} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={24} placeholder="+91 98765 43210" placeholderTextColor={t.muted}/>
      {formError!==''&&<Txt color={t.danger}>{formError}</Txt>}
      <Button icon="checkmark" onPress={saveContact}>Save contact</Button><Button tone="outline" onPress={()=>setFormOpen(false)}>Cancel</Button>
    </Sheet>
    <Sheet visible={messageOpen} onClose={()=>setMessageOpen(false)}>
      <Txt kind="heading">Your alert message</Txt><Txt>SafeNest will append a location link or a note if location is unavailable.</Txt>
      <TextInput accessibilityLabel="Emergency message" style={[...fieldStyle,{minHeight:105,textAlignVertical:'top'}]} value={messageDraft} onChangeText={setMessageDraft} multiline maxLength={MAX_MESSAGE}/>
      <View style={s.between}><Pressable accessibilityRole="button" onPress={()=>setMessageDraft(DEFAULT_MESSAGE)}><Txt color={t.primary}>Restore default</Txt></Pressable><Txt kind="caption">{messageDraft.length}/{MAX_MESSAGE}</Txt></View>
      {messageError!==''&&<Txt color={t.danger}>{messageError}</Txt>}
      <Button icon="checkmark" onPress={saveMessage}>Save message</Button><Button tone="outline" onPress={()=>setMessageOpen(false)}>Cancel</Button>
    </Sheet>
    <Sheet visible={countdown!==null} onClose={cancel}>
      <Txt kind="heading">{prefs.demo?'Practice countdown':'Preparing SOS'}</Txt>
      <View style={s.countdownWrap}><Text style={{color:t.danger,fontWeight:'900',fontSize:65}}>{countdown??0}</Text><Txt>seconds to cancel</Txt><View style={[s.row,{width:'100%',gap:5}]}>{[1,2,3,4,5].map(n=><View key={n} style={{flex:1,height:7,borderRadius:5,backgroundColor:n<=(countdown??0)?t.danger:t.dangerSoft}}/>)}</View></View>
      <Txt>{prefs.demo?'No real messages or GPS will be used.':'You will review the alert before sending it.'}</Txt><Button tone="outline" icon="close" onPress={cancel}>Cancel alert</Button>
    </Sheet>
    <Sheet visible={locationOpen} onClose={()=>setLocationOpen(false)}>
      <Txt kind="heading">{prefs.demo?'Practice location preview':'Location preview'}</Txt>
      <LocationPreview key={snapshot?.timestamp??'none'} snapshot={prefs.demo?null:snapshot} demo={prefs.demo} note={prefs.demo?'In live mode you can capture a GPS fix and choose to load a map.':locationNote}/>
      <Button tone="outline" onPress={()=>setLocationOpen(false)}>Close</Button>
    </Sheet>
    <Sheet visible={prepared!==null} onClose={()=>{if(!sharing)setPrepared(null);}}>
      <Txt kind="heading">{prepared?.demo?'Practice complete':'Review your alert'}</Txt>
      <Txt kind="caption">{prepared?.contact?'To: '+prepared.contact.name:'No contact selected'}</Txt>
      <LocationPreview key={prepared?.location?.timestamp??'practice'} snapshot={prepared?.location??null} demo={prepared?.demo??true} note={prepared?.note??''}/>
      <View style={[s.messageBox,{backgroundColor:t.bg,borderColor:t.border}]}><Txt kind="label">MESSAGE PREVIEW</Txt><Text selectable style={{fontSize:14,lineHeight:21,color:t.text}}>{prepared?.message}</Text></View>
      {prepared?.demo?<Button icon="checkmark" onPress={()=>setPrepared(null)}>Done</Button>:<>
        <Button icon="chatbubble-outline" tone="danger" disabled={sharing} onPress={()=>void share('sms')}>Open SMS composer</Button>
        <Button icon="logo-whatsapp" tone="outline" disabled={sharing} onPress={()=>void share('whatsapp')}>Open WhatsApp</Button>
        <Txt kind="caption">You must confirm Send in the external app. Delivery is not verified.</Txt>
        <Button tone="outline" disabled={sharing} onPress={()=>setPrepared(null)}>Close</Button>
      </>}
    </Sheet>
  </SafeAreaView></ThemeContext.Provider>;
}
export default function App(){return <SafeAreaProvider><AppContent/></SafeAreaProvider>;}
const s=StyleSheet.create({
 shell:{flex:1},loading:{flex:1,justifyContent:'center',alignItems:'center'},
 header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:20,paddingTop:11,paddingBottom:12,gap:10},
 row:{flexDirection:'row',alignItems:'center',gap:11},between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
 brandMark:{width:43,height:43,borderRadius:14,justifyContent:'center',alignItems:'center'},
 content:{paddingHorizontal:20,paddingVertical:12,paddingBottom:28,gap:14},
 hero:{alignItems:'center',gap:15,paddingVertical:5},
 sosOuter:{width:199,height:199,borderRadius:100,alignItems:'center',justifyContent:'center'},
 sosMiddle:{width:178,height:178,borderRadius:90,borderWidth:1.5,alignItems:'center',justifyContent:'center'},
 sosInner:{width:160,height:160,borderRadius:81,alignItems:'center',justifyContent:'center',gap:4},
 sosText:{fontSize:45,fontWeight:'900',letterSpacing:-1,lineHeight:53},
 avatar:{width:50,height:50,borderRadius:16,alignItems:'center',justifyContent:'center'},
 info:{flexDirection:'row',gap:11,borderRadius:17,padding:15,alignItems:'flex-start'},
 nav:{flexDirection:'row',padding:6,borderWidth:1,borderRadius:23,marginHorizontal:12,marginBottom:5,gap:4},
 navItem:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',gap:5,borderRadius:17},
 overlay:{flex:1,backgroundColor:'#081814AA',justifyContent:'flex-end'},
 sheet:{maxHeight:'92%',borderTopLeftRadius:29,borderTopRightRadius:29,paddingHorizontal:22,paddingTop:10,paddingBottom:Platform.OS==='ios'?25:16},
 sheetContent:{gap:13,paddingTop:13,paddingBottom:15},handle:{height:5,width:40,borderRadius:5,alignSelf:'center'},
 field:{borderRadius:13,borderWidth:1,padding:13,minHeight:49,fontSize:16},
 banner:{borderRadius:11,marginHorizontal:20,padding:11},
 divider:{height:1},messageBox:{borderWidth:1,borderRadius:14,padding:13,gap:8},
 locationBox:{padding:14,borderRadius:15,gap:10},
 countdownWrap:{alignItems:'center',gap:8,paddingVertical:10},
 onboardMark:{width:188,height:188,borderRadius:95,alignItems:'center',justifyContent:'center',alignSelf:'center'},
 onboardInner:{width:145,height:145,borderRadius:73,alignItems:'center',justifyContent:'center'}
});
