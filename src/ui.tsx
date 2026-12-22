import React, { createContext, useContext, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
export type IconName = ComponentProps<typeof Ionicons>['name'];
export const light = {
  bg:'#F2F6F3', surface:'#FFFFFF', text:'#17312E', muted:'#516562', border:'#DDE8E2',
  primary:'#146B61', primarySoft:'#DDEFE8', danger:'#AE3D42', dangerSoft:'#FBE7E5',
  onPrimary:'#FFFFFF', onDanger:'#FFFFFF', subtle:'#EAF1EC', nav:'#FFFFFF',
};
export const dark = {
  bg:'#0F1F1D', surface:'#192D2A', text:'#EFF9F3', muted:'#B3CFC3', border:'#304743',
  primary:'#93D9C1', primarySoft:'#263E36', danger:'#FF9CA0', dangerSoft:'#4A3032',
  onPrimary:'#102D26', onDanger:'#3A171A', subtle:'#233936', nav:'#192D2A',
};
export const ThemeContext = createContext(light);
export function useTheme(){return useContext(ThemeContext);}
export function Txt({children,kind='body',color,style}:{children:React.ReactNode;kind?:'headline'|'heading'|'body'|'label'|'caption'|'title';color?:string;style?:any}) {
  const t=useTheme();return <Text style={[styles[kind],{color:color??(['body','caption','label'].includes(kind)?t.muted:t.text)},style]}>{children}</Text>;
}
export function Card({children,style}:{children:React.ReactNode;style?:any}) {const t=useTheme();return <View style={[styles.card,{backgroundColor:t.surface,borderColor:t.border},style]}>{children}</View>;}
export function IconBox({name,tone='primary',size=22}:{name:IconName;tone?:'primary'|'danger';size?:number}) {const t=useTheme();return <View style={[styles.iconBox,{backgroundColor:tone==='danger'?t.dangerSoft:t.primarySoft}]}><Ionicons name={name} size={size} color={tone==='danger'?t.danger:t.primary}/></View>;}
export function Button({children,icon,onPress,tone='primary',disabled=false}:{children:string;icon?:IconName;onPress:()=>void;tone?:'primary'|'outline'|'danger';disabled?:boolean}) {const t=useTheme(),bg=tone==='outline'?t.surface:tone==='danger'?t.danger:t.primary,fg=tone==='outline'?t.text:tone==='danger'?t.onDanger:t.onPrimary;return <Pressable accessibilityRole="button" accessibilityLabel={children} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,{backgroundColor:bg,borderColor:tone==='outline'?t.border:bg,opacity:disabled?.48:pressed?.78:1}]}>{icon&&<Ionicons name={icon} size={19} color={fg}/>}<Text style={[styles.btnText,{color:fg}]}>{children}</Text></Pressable>;}
export function SmallAction({label,icon,onPress,disabled=false}:{label:string;icon:IconName;onPress:()=>void;disabled?:boolean}){const t=useTheme();return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.small,{backgroundColor:t.subtle,opacity:disabled?.45:pressed?.7:1}]}><Ionicons name={icon} color={t.primary} size={22}/></Pressable>;}
export function Pill({name,icon,tone='primary'}:{name:string;icon?:IconName;tone?:'primary'|'danger'}){const t=useTheme();return <View style={[styles.pill,{backgroundColor:tone==='danger'?t.dangerSoft:t.primarySoft}]}>{icon&&<Ionicons name={icon} size={13} color={tone==='danger'?t.danger:t.primary}/>}<Text style={{fontSize:11,fontWeight:'700',color:tone==='danger'?t.danger:t.primary}}>{name}</Text></View>;}
const styles=StyleSheet.create({
  headline:{fontSize:31,fontWeight:'800',letterSpacing:-1.2,lineHeight:37},
  heading:{fontSize:23,fontWeight:'800',letterSpacing:-.55,lineHeight:29},
  title:{fontSize:16,fontWeight:'700',letterSpacing:-.15},
  body:{fontSize:14,lineHeight:21},caption:{fontSize:12,lineHeight:17},label:{fontSize:11,fontWeight:'800',letterSpacing:1.05},
  card:{borderWidth:1,borderRadius:22,padding:17,gap:13},
  iconBox:{width:43,height:43,borderRadius:14,justifyContent:'center',alignItems:'center'},
  button:{minHeight:50,borderRadius:14,borderWidth:1,paddingHorizontal:14,paddingVertical:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9},
  btnText:{fontSize:15,fontWeight:'700',textAlign:'center'},small:{width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:13},pill:{alignSelf:'flex-start',paddingHorizontal:9,paddingVertical:6,borderRadius:18,flexDirection:'row',alignItems:'center',gap:4}
});
