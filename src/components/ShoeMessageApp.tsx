import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, BookOpen, Check, Copy, Download, FileArchive, FileText, Footprints, Heart, Settings as Gear, LoaderCircle, Paperclip, Send, Trash2, X, Plus, Camera, Image as ImageIcon, Mic, Smile, ThumbsUp, Square, Pencil, RefreshCw, Share2, Search, Pin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  downloadImageAttachment,
  isTemporaryImageExpired,
  uploadImageAttachment,
  uploadConversationAttachment,
  validateImageFile,
} from "@/lib/image-attachments";
import { advanceRevealClick, isAllowedUsername, SECOND_ACCESS_ID, SHOE_MESSAGES } from "@/lib/shoeshoe";

const SHOE_IMAGE = "https://shoeless.vercel.app/20261208_105117.png?v=2";
// Emoji artwork: Microsoft Fluent Emoji (MIT License), served from the upstream asset repository.
const optimizeEmojiImage = (src: string) => `https://images.weserv.nl/?url=${encodeURIComponent(src)}&q=70&output=webp`;

const FLUENT_EMOJI_ASSETS: { emoji: string; src: string }[] = [
  {
    "emoji": "😀",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grinning face/3D/grinning_face_3d.png"
  },
  {
    "emoji": "😂",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with tears of joy/3D/face_with_tears_of_joy_3d.png"
  },
  {
    "emoji": "🥹",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face holding back tears/3D/face_holding_back_tears_3d.png"
  },
  {
    "emoji": "😍",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with heart-eyes/3D/smiling_face_with_heart-eyes_3d.png"
  },
  {
    "emoji": "😘",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face blowing a kiss/3D/face_blowing_a_kiss_3d.png"
  },
  {
    "emoji": "😊",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with smiling eyes/3D/smiling_face_with_smiling_eyes_3d.png"
  },
  {
    "emoji": "😭",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Loudly crying face/3D/loudly_crying_face_3d.png"
  },
  {
    "emoji": "😎",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with sunglasses/3D/smiling_face_with_sunglasses_3d.png"
  },
  {
    "emoji": "🤔",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Thinking face/3D/thinking_face_3d.png"
  },
  {
    "emoji": "🙄",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with rolling eyes/3D/face_with_rolling_eyes_3d.png"
  },
  {
    "emoji": "📌",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pushpin/3D/pushpin_3d.png"
  },
  {
    "emoji": "❤️",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Red heart/3D/red_heart_3d.png"
  },
  {
    "emoji": "💕",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Two hearts/3D/two_hearts_3d.png"
  },
  {
    "emoji": "🔥",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Fire/3D/fire_3d.png"
  },
  {
    "emoji": "👍",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Thumbs up/Default/3D/thumbs_up_3d_default.png"
  },
  {
    "emoji": "🙏",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Folded hands/Default/3D/folded_hands_3d_default.png"
  },
  {
    "emoji": "🎉",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Party popper/3D/party_popper_3d.png"
  },
  {
    "emoji": "👏",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Clapping hands/Default/3D/clapping_hands_3d_default.png"
  },
  {
    "emoji": "🥰",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with hearts/3D/smiling_face_with_hearts_3d.png"
  },
  {
    "emoji": "😅",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grinning face with sweat/3D/grinning_face_with_sweat_3d.png"
  },
  {
    "emoji": "💀",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Skull/3D/skull_3d.png"
  },
  {
    "emoji": "✨",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sparkles/3D/sparkles_3d.png"
  },
  {
    "emoji": "💙",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Blue heart/3D/blue_heart_3d.png"
  },
  {
    "emoji": "🤍",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/White heart/3D/white_heart_3d.png"
  },
  {
    "emoji": "🤣",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rolling on the floor laughing/3D/rolling_on_the_floor_laughing_3d.png"
  },
  {
    "emoji": "😴",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sleeping face/3D/sleeping_face_3d.png"
  },
  {
    "emoji": "🤝",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Handshake/3D/handshake_3d.png"
  },
  {
    "emoji": "🥳",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Partying face/3D/partying_face_3d.png"
  },
  {
    "emoji": "😢",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crying face/3D/crying_face_3d.png"
  },
  {
    "emoji": "😡",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Angry face/3D/angry_face_3d.png"
  },
  {
    "emoji": "💯",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Hundred points/3D/hundred_points_3d.png"
  },
  {
    "emoji": "🫶",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Heart hands/Default/3D/heart_hands_3d_default.png"
  },
  {
    "emoji": "👀",
    "src": "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Eyes/3D/eyes_3d.png"
  },
  { emoji: "😃", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grinning face with big eyes/3D/grinning_face_with_big_eyes_3d.png" },
  { emoji: "😆", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grinning squinting face/3D/grinning_squinting_face_3d.png" },
  { emoji: "😉", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Winking face/3D/winking_face_3d.png" },
  { emoji: "😋", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face savoring food/3D/face_savoring_food_3d.png" },
  { emoji: "😜", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Winking face with tongue/3D/winking_face_with_tongue_3d.png" },
  { emoji: "🤗", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Open hands/Default/3D/open_hands_3d_default.png" },
  { emoji: "🤩", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star-struck/3D/star-struck_3d.png" },
  { emoji: "🥺", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pleading face/3D/pleading_face_3d.png" },
  { emoji: "😤", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with steam from nose/3D/face_with_steam_from_nose_3d.png" },
  { emoji: "😱", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face screaming in fear/3D/face_screaming_in_fear_3d.png" },
  { emoji: "🤯", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Exploding head/3D/exploding_head_3d.png" },
  { emoji: "🤮", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face vomiting/3D/face_vomiting_3d.png" },
  { emoji: "🤫", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Shushing face/3D/shushing_face_3d.png" },
  { emoji: "🤭", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with hand over mouth/3D/face_with_hand_over_mouth_3d.png" },
  { emoji: "😇", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with halo/3D/smiling_face_with_halo_3d.png" },
  { emoji: "😈", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling face with horns/3D/smiling_face_with_horns_3d.png" },
  { emoji: "👻", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Ghost/3D/ghost_3d.png" },
  { emoji: "💩", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pile of poo/3D/pile_of_poo_3d.png" },
  { emoji: "💔", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Broken heart/3D/broken_heart_3d.png" },
  { emoji: "💖", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sparkling heart/3D/sparkling_heart_3d.png" },
  { emoji: "💗", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Growing heart/3D/growing_heart_3d.png" },
  { emoji: "💜", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Purple heart/3D/purple_heart_3d.png" },
  { emoji: "💚", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Green heart/3D/green_heart_3d.png" },
  { emoji: "🖤", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Black heart/3D/black_heart_3d.png" },
  { emoji: "🌹", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rose/3D/rose_3d.png" },
  { emoji: "🌸", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cherry blossom/3D/cherry_blossom_3d.png" },
  { emoji: "⭐", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" },
  { emoji: "🌈", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rainbow/3D/rainbow_3d.png" },
  { emoji: "☀️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sun/3D/sun_3d.png" },
  { emoji: "🍕", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pizza/3D/pizza_3d.png" },
  { emoji: "🍓", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Strawberry/3D/strawberry_3d.png" },
  { emoji: "🐱", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cat face/3D/cat_face_3d.png" },
  { emoji: "😁", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Beaming face with smiling eyes/3D/beaming_face_with_smiling_eyes_3d.png" },
  { emoji: "😄", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grinning face with smiling eyes/3D/grinning_face_with_smiling_eyes_3d.png" },
  { emoji: "😏", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smirking face/3D/smirking_face_3d.png" },
  { emoji: "😒", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Unamused face/3D/unamused_face_3d.png" },
  { emoji: "😔", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pensive face/3D/pensive_face_3d.png" },
  { emoji: "😕", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Confused face/3D/confused_face_3d.png" },
  { emoji: "🙃", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Upside-down face/3D/upside-down_face_3d.png" },
  { emoji: "😬", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grimacing face/3D/grimacing_face_3d.png" },
  { emoji: "😮", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with open mouth/3D/face_with_open_mouth_3d.png" },
  { emoji: "😯", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Hushed face/3D/hushed_face_3d.png" },
  { emoji: "😲", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Astonished face/3D/astonished_face_3d.png" },
  { emoji: "😳", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Flushed face/3D/flushed_face_3d.png" },
  { emoji: "🥵", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Hot face/3D/hot_face_3d.png" },
  { emoji: "🥶", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cold face/3D/cold_face_3d.png" },
  { emoji: "🤢", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Nauseated face/3D/nauseated_face_3d.png" },
  { emoji: "🤧", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sneezing face/3D/sneezing_face_3d.png" },
  { emoji: "😷", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with medical mask/3D/face_with_medical_mask_3d.png" },
  { emoji: "🤒", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with thermometer/3D/face_with_thermometer_3d.png" },
  { emoji: "🤕", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with head-bandage/3D/face_with_head-bandage_3d.png" },
  { emoji: "🥴", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Woozy face/3D/woozy_face_3d.png" },
  { emoji: "🤠", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cowboy hat face/3D/cowboy_hat_face_3d.png" },
  { emoji: "🤓", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Nerd face/3D/nerd_face_3d.png" },
  { emoji: "🧐", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Face with monocle/3D/face_with_monocle_3d.png" },
  { emoji: "🤡", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Clown face/3D/clown_face_3d.png" },
  { emoji: "💋", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Kiss mark/3D/kiss_mark_3d.png" },
  { emoji: "👄", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Mouth/3D/mouth_3d.png" },
  { emoji: "👅", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Tongue/3D/tongue_3d.png" },
  { emoji: "👂", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Ear/Dark/3D/ear_3d_dark.png" },
  { emoji: "👃", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Nose/Dark/3D/nose_3d_dark.png" },
  { emoji: "👁️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Eye/3D/eye_3d.png" },
  { emoji: "🧠", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" },
  { emoji: "💪", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Flexed biceps/Dark/3D/flexed_biceps_3d_dark.png" },
  { emoji: "🦾", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Mechanical arm/3D/mechanical_arm_3d.png" },
  { emoji: "🦿", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Mechanical leg/3D/mechanical_leg_3d.png" },
  { emoji: "🦵", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Leg/Dark/3D/leg_3d_dark.png" },
  { emoji: "🦶", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Foot/Dark/3D/foot_3d_dark.png" },
  { emoji: "👋", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Waving hand/Dark/3D/waving_hand_3d_dark.png" },
  { emoji: "🤚", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Raised back of hand/Dark/3D/raised_back_of_hand_3d_dark.png" },
  { emoji: "✋", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Raised hand/Dark/3D/raised_hand_3d_dark.png" },
  { emoji: "🖐️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Hand with fingers splayed/Dark/3D/hand_with_fingers_splayed_3d_dark.png" },
  { emoji: "🤌", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pinched fingers/Dark/3D/pinched_fingers_3d_dark.png" },
  { emoji: "🤏", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pinching hand/Dark/3D/pinching_hand_3d_dark.png" },
  { emoji: "✌️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Victory hand/Dark/3D/victory_hand_3d_dark.png" },
  { emoji: "🤞", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crossed fingers/Dark/3D/crossed_fingers_3d_dark.png" },
  { emoji: "🤟", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Love-you gesture/Dark/3D/love-you_gesture_3d_dark.png" },
  { emoji: "🤘", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sign of the horns/Dark/3D/sign_of_the_horns_3d_dark.png" },
  { emoji: "🤙", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Call me hand/Dark/3D/call_me_hand_3d_dark.png" },
  { emoji: "👈", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Backhand index pointing left/Dark/3D/backhand_index_pointing_left_3d_dark.png" },
  { emoji: "👉", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Backhand index pointing right/Dark/3D/backhand_index_pointing_right_3d_dark.png" },
  { emoji: "👆", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Backhand index pointing up/Dark/3D/backhand_index_pointing_up_3d_dark.png" },
  { emoji: "👇", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Backhand index pointing down/Dark/3D/backhand_index_pointing_down_3d_dark.png" },
  { emoji: "☝️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Index pointing up/Dark/3D/index_pointing_up_3d_dark.png" },
  { emoji: "✊", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Raised fist/Dark/3D/raised_fist_3d_dark.png" },
  { emoji: "👊", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Oncoming fist/Dark/3D/oncoming_fist_3d_dark.png" },
  { emoji: "🤛", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Left-facing fist/Dark/3D/left-facing_fist_3d_dark.png" },
  { emoji: "🤜", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Right-facing fist/Dark/3D/right-facing_fist_3d_dark.png" },
  { emoji: "🤲", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Palms up together/Dark/3D/palms_up_together_3d_dark.png" },
  { emoji: "👐", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Open hands/Dark/3D/open_hands_3d_dark.png" },
  { emoji: "🙌", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Raising hands/Dark/3D/raising_hands_3d_dark.png" },
  { emoji: "🫂", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/People hugging/3D/people_hugging_3d.png" },
  { emoji: "👣", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Footprints/3D/footprints_3d.png" },
  { emoji: "🦷", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Tooth/3D/tooth_3d.png" },
  { emoji: "🦴", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bone/3D/bone_3d.png" },
  { emoji: "🐶", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Dog face/3D/dog_face_3d.png" },
  { emoji: "🐼", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Panda/3D/panda_3d.png" },
  { emoji: "🐻", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bear/3D/bear_3d.png" },
  { emoji: "🐨", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Koala/3D/koala_3d.png" },
  { emoji: "🦊", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Fox/3D/fox_3d.png" },
  { emoji: "🐸", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Frog/3D/frog_3d.png" },
  { emoji: "🐵", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Monkey face/3D/monkey_face_3d.png" },
  { emoji: "🐧", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Penguin/3D/penguin_3d.png" },
  { emoji: "🐦", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bird/3D/bird_3d.png" },
  { emoji: "🦋", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Butterfly/3D/butterfly_3d.png" },
  { emoji: "🐝", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Honeybee/3D/honeybee_3d.png" },
  { emoji: "🐢", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Turtle/3D/turtle_3d.png" },
  { emoji: "🐬", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Dolphin/3D/dolphin_3d.png" },
  { emoji: "🦈", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Shark/3D/shark_3d.png" },
  { emoji: "🐙", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Octopus/3D/octopus_3d.png" },
  { emoji: "🦄", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Unicorn/3D/unicorn_3d.png" },
  { emoji: "🌻", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sunflower/3D/sunflower_3d.png" },
  { emoji: "🌷", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Tulip/3D/tulip_3d.png" },
  { emoji: "🌼", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Blossom/3D/blossom_3d.png" },
  { emoji: "🍀", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Four leaf clover/3D/four_leaf_clover_3d.png" },
  { emoji: "🌙", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crescent moon/3D/crescent_moon_3d.png" },
  { emoji: "🌞", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sun with face/3D/sun_with_face_3d.png" },
  { emoji: "☁️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cloud/3D/cloud_3d.png" },
  { emoji: "⚡", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/High voltage/3D/high_voltage_3d.png" },
  { emoji: "❄️", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Snowflake/3D/snowflake_3d.png" },
  { emoji: "☔", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Umbrella with rain drops/3D/umbrella_with_rain_drops_3d.png" },
  { emoji: "🍎", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Red apple/3D/red_apple_3d.png" },
  { emoji: "🍌", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Banana/3D/banana_3d.png" },
  { emoji: "🍇", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Grapes/3D/grapes_3d.png" },
  { emoji: "🍉", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Watermelon/3D/watermelon_3d.png" },
  { emoji: "🍒", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cherries/3D/cherries_3d.png" },
  { emoji: "🍑", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Peach/3D/peach_3d.png" },
  { emoji: "🥑", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Avocado/3D/avocado_3d.png" },
  { emoji: "🍔", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Hamburger/3D/hamburger_3d.png" },
  { emoji: "🍟", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/French fries/3D/french_fries_3d.png" },
  { emoji: "🍩", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Doughnut/3D/doughnut_3d.png" },
  { emoji: "🍪", src: "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Cookie/3D/cookie_3d.png" },
];

function renderFluentEmojiText(value: string, emojiOnly = false): ReactNode {
  const emojiByGlyph = new Map(FLUENT_EMOJI_ASSETS.map((asset) => [asset.emoji, asset.src]));
  const emojiPattern = new RegExp(
    `(${FLUENT_EMOJI_ASSETS.map(({ emoji }) => emoji).sort((a, b) => b.length - a.length).join("|")})`,
    "gu",
  );
  const renderLine = (line: string, lineIndex: number) => (
    <span key={lineIndex} style={{ display: "block", width: "100%", minWidth: 0, textAlign: "left", direction: "ltr", unicodeBidi: "isolate" }}>
      {line.split(emojiPattern).map((part, index) => {
        const src = emojiByGlyph.get(part);
        return src
          ? <img key={index} src={optimizeEmojiImage(src)} alt={part} draggable={false} loading="lazy" className="mx-0.5 inline-block align-[-0.28em] object-contain" style={emojiOnly ? { width: "1.755em", height: "1.755em" } : { width: "1.35em", height: "1.35em" }} />
          : part;
      })}
    </span>
  );
  return value.split("\n").map((line, index) => renderLine(line.replace(/^[\t ]+/, ""), index));
}

const PROFILE_IMAGES: Record<string, string> = {
  "222222": "https://raw.githubusercontent.com/VYNESHINDEN1417/shoeless/main/dadi.png",
  "042521": "https://raw.githubusercontent.com/VYNESHINDEN1417/shoeless/main/mami.png",
};
type ShoeMessageRow = Tables<"shoe_messages">;
type ShoeConversationRow = Tables<"shoe_conversations">;
type Screen = "login" | "catalogue" | "conversations" | "conversation" | "share-access";

const SENDER_STORAGE_KEY = "shoeshoe-sender-id";
const PENDING_EXPIRY_DELETIONS_KEY = "shoeshoe-pending-expiry-deletions";
type PendingExpiryDeletion = { messageId: string; attachmentPath: string };

function getSenderId(accountId: string) {
  try {
    const storageKey = accountId === SECOND_ACCESS_ID ? `${SENDER_STORAGE_KEY}-222222` : SENDER_STORAGE_KEY;
    const storedId = window.localStorage.getItem(storageKey);
    if (storedId) {
      // Older 222222 sessions may have stored a bare UUID before account prefixes
      // were introduced. Normalize it so this account never sees its own messages
      // as incoming messages with a shoe avatar.
      if (accountId === SECOND_ACCESS_ID && !storedId.startsWith("222222:")) {
        window.localStorage.setItem(`${storageKey}-legacy`, storedId);
        const normalizedId = `222222:${storedId}`;
        window.localStorage.setItem(storageKey, normalizedId);
        return normalizedId;
      }
      return storedId;
    }

    const newId = window.crypto.randomUUID();
    const accountSenderId = accountId === SECOND_ACCESS_ID ? `222222:${newId}` : newId;
    window.localStorage.setItem(storageKey, accountSenderId);
    return accountSenderId;
  } catch {
    const newId = window.crypto.randomUUID();
    return accountId === SECOND_ACCESS_ID ? `222222:${newId}` : newId;
  }
}

function getLegacySenderId(accountId: string) {
  if (accountId !== SECOND_ACCESS_ID) return "";
  try {
    return window.localStorage.getItem(`${SENDER_STORAGE_KEY}-222222-legacy`) ?? "";
  } catch {
    return "";
  }
}

function sortMessages(messages: ShoeMessageRow[]) {
  return [...messages].sort((left, right) => {
    const byTime = new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
    return byTime === 0 ? left.id.localeCompare(right.id) : byTime;
  });
}

const REACTION_EVENT_PREFIX = "__SHOESHOE_REACTION__:";
const PIN_EVENT_PREFIX = "__SHOESHOE_PIN__:";
const EDIT_EVENT_PREFIX = "__SHOESHOE_EDIT__:";
const REPLY_EVENT_PREFIX = "__SHOESHOE_REPLY__:";
const DELETE_EVENT_PREFIX = "__SHOESHOE_DELETE__:";
const NSFW_ATTACHMENT_PREFIX = "__SHOESHOE_NSFW__:";
const IMAGE_SHARE_EVENT_PREFIX = "__SHOESHOE_IMAGE_SHARE__:";
const IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX = "__SHOESHOE_IMAGE_DOWNLOAD__:";
const PUBLIC_UPLOAD_SESSION_PREFIX = "__SHOESHOE_PUBLIC_UPLOAD_SESSION__:";
const PUBLIC_UPLOAD_FILE_PREFIX = "__SHOESHOE_PUBLIC_UPLOAD_FILE__:";
function parseReplyContent(content: string) {
  const isNsfw = content.startsWith(NSFW_ATTACHMENT_PREFIX);
  const normalized = isNsfw ? content.slice(NSFW_ATTACHMENT_PREFIX.length) : content;
  if (!normalized.startsWith(REPLY_EVENT_PREFIX)) return { replyToId: null as string | null, body: normalized, isNsfw };
  try { const parsed = JSON.parse(normalized.slice(REPLY_EVENT_PREFIX.length)) as { replyToId?: string; body?: string }; if (typeof parsed.replyToId === "string" && typeof parsed.body === "string") return { replyToId: parsed.replyToId, body: parsed.body, isNsfw }; } catch { /* malformed metadata */ }
  return { replyToId: null, body: normalized, isNsfw };
}
function encodeReplyContent(body: string, replyToId: string | null, isNsfw = false) { const encoded = replyToId ? `${REPLY_EVENT_PREFIX}${JSON.stringify({ replyToId, body })}` : body; return isNsfw ? `${NSFW_ATTACHMENT_PREFIX}${encoded}` : encoded; }

function parseEditEvent(message: ShoeMessageRow) {
  if (message.shoe_id !== null || message.attachment_path !== null || !message.content.startsWith(EDIT_EVENT_PREFIX)) return null;
  try {
    const parsed = JSON.parse(message.content.slice(EDIT_EVENT_PREFIX.length)) as { messageId?: string; body?: string; replyToId?: string | null };
    if (typeof parsed.messageId === "string" && typeof parsed.body === "string") {
      return { messageId: parsed.messageId, body: parsed.body, replyToId: typeof parsed.replyToId === "string" ? parsed.replyToId : null };
    }
  } catch { /* malformed edit event */ }
  return null;
}

function parseDeleteEvent(message: ShoeMessageRow) {
  if (message.shoe_id !== null || message.attachment_path !== null || !message.content.startsWith(DELETE_EVENT_PREFIX)) return null;
  try {
    const parsed = JSON.parse(message.content.slice(DELETE_EVENT_PREFIX.length)) as { messageId?: string };
    return typeof parsed.messageId === "string" ? { messageId: parsed.messageId } : null;
  } catch { return null; }
}

function isImageShareEvent(message: ShoeMessageRow) {
  return message.shoe_id === null && message.content.startsWith(IMAGE_SHARE_EVENT_PREFIX);
}

function isImageShareDownloadEvent(message: ShoeMessageRow) {
  return message.shoe_id === null && message.content.startsWith(IMAGE_SHARE_DOWNLOAD_EVENT_PREFIX);
}

function parseReactionEvent(message: ShoeMessageRow) {
  if (message.shoe_id !== null || message.attachment_path !== null) return null;
  const match = message.content.match(/^__SHOESHOE_REACTION__:(heart|unheart|laugh|unlaugh|like|unlike|love|unlove|yum|unyum):([0-9a-f-]{36})$/i);
  if (!match) return null;
  return { action: match[1] as "heart" | "unheart" | "laugh" | "unlaugh" | "like" | "unlike" | "love" | "unlove" | "yum" | "unyum", messageId: match[2]! };
}

function parsePinEvent(message: ShoeMessageRow) {
  if (message.shoe_id !== null || message.attachment_path !== null) return null;
  const match = message.content.match(/^__SHOESHOE_PIN__:(pin|unpin):([0-9a-f-]{36})$/i);
  return match ? { action: match[1] as "pin" | "unpin", messageId: match[2]! } : null;
}

function getActivePinnedMessageIds(messages: ShoeMessageRow[]) {
  const active = new Set<string>();
  sortMessages(messages).forEach((message) => {
    const event = parsePinEvent(message);
    if (!event) return;
    if (event.action === "pin") active.add(event.messageId);
    else active.delete(event.messageId);
  });
  return active;
}

function getActiveReactions(messages: ShoeMessageRow[]) {
  // Sender IDs are device-local, so key by the participant's account identity.
  // Each participant can hold exactly one reaction per message, independently.
  type ActiveReaction = { message_id: string; sender_id: string; reaction: "heart" | "laugh" | "like" | "love" | "yum"; order: number };
  const active = new Map<string, ActiveReaction>();
  sortMessages(messages).forEach((message, order) => {
    const event = parseReactionEvent(message);
    if (!event) return;
    const reaction = event.action.replace(/^un/, "") as "heart" | "laugh" | "like" | "love" | "yum";
    const accountId = getMessageAccountId(message.sender_id);
    const key = `${event.messageId}:${accountId}`;
    if (event.action.startsWith("un")) {
      active.delete(key);
    } else {
      active.set(key, { message_id: event.messageId, sender_id: accountId, reaction, order });
    }
  });

  return Array.from(active.values()).map(({ order: _order, ...reaction }) => reaction);
}

function mergeMessages(existing: ShoeMessageRow[], incoming: ShoeMessageRow[]) {
  const rows = new Map<string, ShoeMessageRow>();
  for (const message of existing) rows.set(message.id, message);
  for (const message of incoming) rows.set(message.id, message);
  return sortMessages(Array.from(rows.values()));
}

function formatLastSeen(lastSeen: string | null) {
  if (!lastSeen) return "Never active";
  const timestamp = new Date(lastSeen).getTime();
  if (!Number.isFinite(timestamp)) return "Status unavailable";
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (elapsedMinutes < 1) return "Active just now";
  if (elapsedMinutes < 60) return `Active ${elapsedMinutes} ${elapsedMinutes === 1 ? "minute" : "minutes"} ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `Active ${elapsedHours} ${elapsedHours === 1 ? "hour" : "hours"} ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays === 1) return "Active yesterday";
  return `Active ${elapsedDays} days ago`;
}

function isMessageOwnedByAccount(message: ShoeMessageRow, senderId: string, legacySenderId: string, accountId: string) {
  // Exact device IDs cover the current and legacy local sessions. Account-prefixed
  // IDs cover other devices, while legacy bare UUIDs belong to the MAMI account.
  return message.sender_id === senderId || Boolean(legacySenderId && message.sender_id === legacySenderId) || message.sender_id.startsWith(`${accountId}:`) || getMessageAccountId(message.sender_id) === accountId;
}

function getMessageAccountId(senderId: string) {
  // 042521 messages created before account prefixes were introduced use a bare UUID.
  if (senderId === "222222" || senderId.startsWith("222222:")) return "222222";
  if (senderId === "042521" || senderId.startsWith("042521:")) return "042521";
  return "042521";
}

function getMessageDayKey(createdAt: string) {
  const date = new Date(createdAt);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatMessageDay(createdAt: string) {
  const date = new Date(createdAt);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (getMessageDayKey(createdAt) === getMessageDayKey(today.toISOString())) return "Today";
  if (getMessageDayKey(createdAt) === getMessageDayKey(yesterday.toISOString())) return "Yesterday";

  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  }).format(date);
}

function formatTime(createdAt: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(createdAt));
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function MessageAttachmentImage({ path, onDoubleTap, onExpire, isNsfw = false, isOwnMessage = false, isPinned = false, createdAt, expiresAt }: { path: string; onDoubleTap: () => void; onExpire: () => Promise<void>; isNsfw?: boolean; isOwnMessage?: boolean; isPinned?: boolean; createdAt: string; expiresAt?: string | null }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const parsedExpiry = expiresAt ? new Date(expiresAt).getTime() : Number.NaN;
  const nsfwExpiresAt = Number.isFinite(parsedExpiry) ? parsedExpiry : new Date(createdAt).getTime() + 10 * 60 * 1000;
  const nsfwRemainingMs = Math.max(0, nsfwExpiresAt - now);
  const nsfwCountdown = `${String(Math.floor(nsfwRemainingMs / 60000)).padStart(2, "0")}:${String(Math.floor((nsfwRemainingMs % 60000) / 1000)).padStart(2, "0")}`;
  const [revealed, setRevealed] = useState(!isNsfw);
  const [revealTapCount, setRevealTapCount] = useState(0);
  const revealTapTimerRef = useRef<number | null>(null);
  const suppressNextClickRef = useRef(false);
  const lastTapRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const expiryDeletionStartedRef = useRef(false);

  useEffect(() => () => {
    if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    if (revealTapTimerRef.current !== null) window.clearTimeout(revealTapTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isNsfw) return;
    const countdown = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(countdown);
  }, [isNsfw]);

  useEffect(() => {
    if (!isNsfw || nsfwRemainingMs > 0) return;
    setExpired(true);
    setImageUrl(null);
    setDialogOpen(false);
    lastTapRef.current = null;
    if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
    if (!expiryDeletionStartedRef.current) {
      expiryDeletionStartedRef.current = true;
      void onExpire().catch(() => {
        // The image stays hidden locally even if server-side deletion is rejected.
      });
    }
  }, [isNsfw, nsfwRemainingMs, onExpire]);

  useEffect(() => {
    if (!path.startsWith("temporary/")) return;
    const expiryCheck = window.setInterval(() => {
      if (isTemporaryImageExpired(path)) {
        setExpired(true);
        setImageUrl(null);
        setDialogOpen(false);
      }
    }, 5000);
    return () => window.clearInterval(expiryCheck);
  }, [path]);

  function handleImageTap(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (isNsfw && !revealed) {
      const nextCount = revealTapCount + 1;
      setRevealTapCount(nextCount);
      if (revealTapTimerRef.current !== null) window.clearTimeout(revealTapTimerRef.current);
      if (nextCount >= 3) {
        setRevealed(true);
        setRevealTapCount(0);
        revealTapTimerRef.current = null;
      } else {
        revealTapTimerRef.current = window.setTimeout(() => {
          setRevealTapCount(0);
          revealTapTimerRef.current = null;
        }, 2000);
      }
      return;
    }
    const now = Date.now();
    if (lastTapRef.current !== null && now - lastTapRef.current < 650) {
      if (tapTimerRef.current !== null) window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
      lastTapRef.current = null;
      onDoubleTap();
      return;
    }

    lastTapRef.current = now;
    tapTimerRef.current = window.setTimeout(() => {
      setDialogOpen(true);
      lastTapRef.current = null;
      tapTimerRef.current = null;
    }, 650);
  }
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let active = true;
    let thumbnailObjectUrl: string | null = null;
    let fullImageObjectUrl: string | null = null;
    setImageUrl(null);
    setFullImageUrl(null);
    setLoading(true);
    setUnavailable(false);
    setExpired(false);
    if ((isNsfw && Date.now() >= nsfwExpiresAt) || isTemporaryImageExpired(path)) {
      setExpired(true);
      setLoading(false);
      return () => { active = false; };
    }

    void downloadImageAttachment(path)
      .then(async (blob) => {
        if (!active) return;
        const bitmap = await createImageBitmap(blob);
        try {
          // Chat previews are capped at 480px on the longest edge. The original
          // stays available separately for the intentional full-screen viewer.
          const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Thumbnail canvas unavailable.");
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const thumbnailBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (result) => result ? resolve(result) : reject(new Error("Thumbnail encoding failed.")),
              "image/webp",
              0.68,
            );
          });
          if (!active) return;
          fullImageObjectUrl = URL.createObjectURL(blob);
          thumbnailObjectUrl = URL.createObjectURL(thumbnailBlob);
          setFullImageUrl(fullImageObjectUrl);
          setImageUrl(thumbnailObjectUrl);
          setLoading(false);
        } finally {
          bitmap.close();
        }
      })
      .catch(() => {
        if (!active) return;
        if (isTemporaryImageExpired(path)) setExpired(true);
        else setUnavailable(true);
        setLoading(false);
      });

    return () => {
      active = false;
      if (thumbnailObjectUrl) URL.revokeObjectURL(thumbnailObjectUrl);
      if (fullImageObjectUrl) URL.revokeObjectURL(fullImageObjectUrl);
    };
  }, [path, isNsfw, nsfwExpiresAt]);

  if (loading && !(isNsfw && nsfwRemainingMs <= 0)) {
    return (
      <div role="status" className="my-2 flex h-36 w-56 items-center justify-center rounded-sm bg-background/40 text-xs">
        Loading image…
      </div>
    );
  }

  if (expired || (isNsfw && nsfwRemainingMs <= 0)) {
    return <p className="my-2 rounded-sm border border-border/60 px-3 py-4 text-xs text-muted-foreground">18+ image expired and is being permanently deleted.</p>;
  }

  if (unavailable || !imageUrl) {
    return (
      <p className="my-2 rounded-sm border border-border/60 px-3 py-4 text-xs text-muted-foreground">
        Image unavailable.
      </p>
    );
  }

  return (
    <div style={isOwnMessage ? { marginLeft: "auto", marginRight: 0, alignSelf: "flex-end", justifyContent: "flex-end", flex: "0 0 auto" } : { marginRight: "auto", marginLeft: 0, alignSelf: "flex-start", justifyContent: "flex-start" }} className={`relative my-2 flex w-fit max-w-full ${isOwnMessage ? "ml-auto justify-end" : "mr-auto justify-start"}`}>
      <button
        type="button"
        aria-label="Open image full screen or double-tap to heart"
        data-message-image-hitbox="true"
        onClick={handleImageTap}
        className="relative z-0 inline-block w-fit max-w-full touch-manipulation cursor-zoom-in rounded-lg border-0 bg-transparent p-0 align-top focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="relative inline-block max-w-full overflow-hidden rounded-lg align-top">
          <img
            src={imageUrl}
            alt="Attached image"
            loading="lazy"
            draggable={false}
            style={{ width: "auto", height: "auto", boxShadow: "0 10px 28px rgba(15, 23, 42, 0.38)", filter: `${isNsfw && !revealed ? "blur(16px) " : ""}${isOwnMessage && (!isNsfw || revealed) ? "drop-shadow(0 0 1px #000)" : ""}` }}
            className="block h-auto w-auto max-h-72 max-w-full select-none rounded-lg object-contain transition-[filter] duration-300"
          />
          {isNsfw && !revealed ? <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/25 text-xs font-semibold tracking-wider text-white">{revealTapCount > 0 ? `18+ · TAP ${revealTapCount}/3` : "18+ · TAP 3 TIMES TO REVEAL"}</span> : null}
          {isNsfw ? <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-semibold tabular-nums tracking-wide text-white shadow">{nsfwRemainingMs <= 0 ? "EXPIRED" : `EXPIRES IN ${nsfwCountdown}`}</span> : null}
          {isPinned ? <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg border-2 border-red-500" /> : null}
        </span>
      </button>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="!fixed !inset-0 !left-0 !top-0 !z-[100] !h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 !rounded-none !border-0 !bg-black !p-0 text-white [&>button]:hidden">
          <DialogTitle className="sr-only">Full-screen image viewer</DialogTitle>
          <div className="flex h-full w-full flex-col bg-black">
            <div className="z-[102] flex h-14 w-full shrink-0 items-center justify-between bg-black px-3 shadow-md">
              <button
                type="button"
                aria-label="Back to conversation"
                title="Back"
                onClick={() => setDialogOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ArrowLeft aria-hidden="true" className="size-6" />
              </button>
              <a
                href={fullImageUrl ?? imageUrl}
                download={path.split("/").pop() || "shoeshoe-image"}
                aria-label="Download image"
                title="Download image"
                onClick={(event) => event.stopPropagation()}
                className="inline-flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Download aria-hidden="true" className="size-5" />
              </a>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
              <img
                src={fullImageUrl ?? imageUrl}
                alt="Full-size image attachment"
                className="max-h-full max-w-full select-none object-contain"
                draggable={false}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}



async function readZipEntry(buffer: ArrayBuffer, wantedPath: string): Promise<string | null> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = view.getUint16(eocd + 10, true);
  let cursor = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  for (let i = 0; i < count && cursor + 46 <= bytes.length; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    if (name === wantedPath) {
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.slice(dataStart, dataStart + compressedSize);
      if (method === 0) return decoder.decode(compressed);
      if (method !== 8) return null;
      const Inflate = DecompressionStream as unknown as new (format: string) => TransformStream;
      const stream = new Blob([compressed]).stream().pipeThrough(new Inflate("deflate-raw"));
      return decoder.decode(await new Response(stream).arrayBuffer());
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

async function makeOfficePreview(file: Blob, extension: string): Promise<string> {
  const buffer = await file.arrayBuffer();
  const parser = new DOMParser();
  const readTextNodes = (xml: string, tag: string) => {
    const doc = parser.parseFromString(xml, "application/xml");
    return Array.from(doc.getElementsByTagName("*")).filter((node) => node.localName === tag).map((node) => node.textContent?.trim() ?? "").filter(Boolean);
  };
  if (extension === "docx") {
    const xml = await readZipEntry(buffer, "word/document.xml");
    return xml ? readTextNodes(xml, "t").join("").replace(/(.{90})/g, "$1\n").slice(0, 5000) : "";
  }
  if (extension === "pptx") {
    const xml = await readZipEntry(buffer, "ppt/slides/slide1.xml");
    return xml ? readTextNodes(xml, "t").join("\n").slice(0, 4000) : "";
  }
  if (extension === "xlsx") {
    const [sheet, shared] = await Promise.all([readZipEntry(buffer, "xl/worksheets/sheet1.xml"), readZipEntry(buffer, "xl/sharedStrings.xml")]);
    if (!sheet) return "";
    const sharedValues = shared ? readTextNodes(shared, "si").map((_, index) => {
      const doc = parser.parseFromString(shared, "application/xml");
      const item = Array.from(doc.getElementsByTagName("*")).filter((node) => node.localName === "si")[index];
      return item ? Array.from(item.getElementsByTagName("*")).filter((node) => node.localName === "t").map((node) => node.textContent ?? "").join("") : "";
    }) : [];
    const doc = parser.parseFromString(sheet, "application/xml");
    const rows = Array.from(doc.getElementsByTagName("*")).filter((node) => node.localName === "row").slice(0, 14);
    return rows.map((row) => Array.from(row.getElementsByTagName("*")).filter((node) => node.localName === "c").slice(0, 8).map((cell) => {
      const value = Array.from(cell.getElementsByTagName("*")).find((node) => node.localName === "v")?.textContent ?? "";
      return cell.getAttribute("t") === "s" ? (sharedValues[Number(value)] ?? "") : value;
    }).join("  |  ")).join("\n").slice(0, 4000);
  }
  return "";
}

function MessageAttachmentFile({ path, isOwnMessage = false, expiresAt }: { path: string; isOwnMessage?: boolean; expiresAt?: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pdfPreviewError, setPdfPreviewError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const expiresAtMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const isExpired = Number.isFinite(expiresAtMs) && now >= expiresAtMs;
  const fileName = path.split("/").pop()?.replace(/^[0-9a-f-]{36}-/i, "") || "Attachment";
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const isAudio = /\.(mp3|m4a|wav|ogg|webm)$/i.test(fileName);
  const isArchive = ["zip", "rar", "7z", "tar", "gz"].includes(extension);
  const isPdf = extension === "pdf";
  const isTextPreview = ["txt", "md", "csv", "log", "json", "xml", "html", "css", "js", "ts", "rtf"].includes(extension);
  const isOfficePreview = ["docx", "xlsx", "pptx"].includes(extension);
  const isSpreadsheet = ["csv", "xlsx"].includes(extension);
  const fileTypeLabel = isPdf ? "PDF DOCUMENT" : ["txt", "md", "rtf", "log"].includes(extension) ? "TEXT DOCUMENT" : ["doc", "docx", "odt"].includes(extension) ? "WORD DOCUMENT" : ["xls", "xlsx", "csv"].includes(extension) ? "SPREADSHEET" : ["ppt", "pptx"].includes(extension) ? "PRESENTATION" : isArchive ? "ARCHIVE FILE" : extension ? extension.toUpperCase() + " FILE" : "FILE ATTACHMENT";
  useEffect(() => {
    if (!expiresAt) return;
    const expiryClock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(expiryClock);
  }, [expiresAt]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (isExpired) {
      setUrl(null);
      setPreviewText(null);
      setFailed(false);
      return () => { active = false; };
    }
    void supabase.storage.from("shoe-attachments").download(path).then(async ({ data, error }) => {
      if (!active) return;
      if (error || !data) { setFailed(true); return; }
      objectUrl = URL.createObjectURL(data);
      setUrl(objectUrl);
      if (isTextPreview) {
        const content = await data.text();
        if (active) setPreviewText(content.slice(0, 12000));
      } else if (isOfficePreview) {
        try {
          const content = await makeOfficePreview(data, extension);
          if (active) setPreviewText(content);
        } catch {
          if (active) setPreviewText("");
        }
      }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path, isTextPreview, isOfficePreview, extension, isExpired]);
  useEffect(() => {
    if (!isPdf || !url) return;
    let cancelled = false;
    let renderTask: { cancel: () => void } | null = null;
    let loadingTask: { destroy: () => Promise<void> } | null = null;
    const loadPdfJs = () => new Promise<any>((resolve, reject) => {
      const existing = (window as Window & { pdfjsLib?: any }).pdfjsLib;
      if (existing) { resolve(existing); return; }
      const script = document.querySelector<HTMLScriptElement>('script[data-shoeless-pdfjs="true"]');
      if (script) {
        script.addEventListener("load", () => resolve((window as Window & { pdfjsLib?: any }).pdfjsLib), { once: true });
        script.addEventListener("error", () => reject(new Error("PDF renderer failed to load")), { once: true });
        return;
      }
      const nextScript = document.createElement("script");
      nextScript.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      nextScript.async = true;
      nextScript.crossOrigin = "anonymous";
      nextScript.dataset.shoelessPdfjs = "true";
      nextScript.onload = () => {
        const library = (window as Window & { pdfjsLib?: any }).pdfjsLib;
        if (library) resolve(library);
        else reject(new Error("PDF renderer did not initialize"));
      };
      nextScript.onerror = () => reject(new Error("PDF renderer failed to load"));
      document.head.appendChild(nextScript);
    });
    const renderFirstPage = async () => {
      try {
        // Use the classic PDF.js build for Android WebView compatibility; never depend on its native PDF iframe support.
        const pdfjs = await loadPdfJs();
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        const response = await fetch(url);
        if (!response.ok) throw new Error("Unable to read PDF preview");
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        loadingTask = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
        const pdf = await (loadingTask as any).promise;
        const page = await pdf.getPage(1);
        if (cancelled) return;
        const canvas = pdfCanvasRef.current;
        if (!canvas) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(248 / baseViewport.width, 1);
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.ceil(viewport.width * pixelRatio);
        canvas.height = Math.ceil(viewport.height * pixelRatio);
        canvas.style.width = "100%";
        canvas.style.height = "auto";
        renderTask = page.render({ canvasContext: context, viewport, transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0] });
        await (renderTask as any).promise;
      } catch (error) {
        if (!cancelled) setPdfPreviewError(true);
      }
    };
    void renderFirstPage();
    return () => {
      cancelled = true;
      try { renderTask?.cancel(); } catch { /* render already completed */ }
      void loadingTask?.destroy().catch(() => undefined);
    };
  }, [isPdf, url]);
  if (failed && !isExpired) return <p className="my-2 text-xs text-muted-foreground">Attachment unavailable.</p>;
  if (isAudio && !isExpired) return url ? <audio className="my-2 max-w-full" controls preload="metadata" src={url}>Audio playback is not supported.</audio> : <p className="my-2 text-xs text-muted-foreground">Loading audio…</p>;
  if (!isOwnMessage) return <div className="my-2 flex items-center gap-2 rounded-md border border-current/20 bg-background/10 p-2 text-left"><Paperclip className="size-4 shrink-0" /><span className="max-w-48 truncate text-xs">{fileName}</span>{isExpired ? <span className="ml-auto text-[10px] font-semibold text-red-600">Expired</span> : url ? <a href={url} download={fileName} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()} className="ml-auto text-xs font-semibold underline">Download</a> : <span className="ml-auto text-xs">Loading…</span>}</div>;
  const stopMessageGesture = (event: React.SyntheticEvent) => event.stopPropagation();
  const openFile = () => { if (url) window.open(url, "_blank", "noopener,noreferrer"); };
  const spreadsheetRows = isSpreadsheet && previewText ? previewText.split("\n").map((row) => row.split("  |  ")) : [];
  return (
    <div className="my-1 w-[264px] max-w-full rounded-2xl border border-slate-200 bg-white p-3 text-left text-slate-800 shadow-sm">
      <div onPointerDown={stopMessageGesture} onClick={stopMessageGesture} className="relative mb-3 h-36 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:shadow-[inset_0_0_18px_rgba(15,23,42,0.38)] after:content-['']">
        {isExpired ? <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-100 px-4 text-center"><FileText aria-hidden="true" className="size-9 text-slate-400" /><span className="text-[10px] font-bold tracking-[0.14em] text-red-600">FILE EXPIRED</span><span className="text-[11px] text-slate-500">This attachment is no longer available.</span></div> : isPdf && url ? <div className="flex h-full w-full items-start justify-center overflow-hidden bg-white"><canvas ref={pdfCanvasRef} aria-label={fileName + " first-page preview"} className="block max-w-full" />{pdfPreviewError ? <span className="absolute self-center px-3 text-center text-[10px] text-slate-500">PDF preview unavailable. Use Open to view the document.</span> : null}</div> :
          isSpreadsheet && previewText !== null && previewText ? <div className="h-full overflow-hidden bg-white p-1"><table className="w-full table-fixed border-collapse text-[7px] leading-3"><tbody>{spreadsheetRows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} className="truncate border border-slate-200 px-1 py-0.5">{cell}</td>)}</tr>)}</tbody></table></div> :
          previewText !== null && previewText ? <pre className="h-full overflow-hidden whitespace-pre-wrap break-words bg-white p-2 text-left font-mono text-[9px] leading-[1.35] text-slate-600">{previewText.slice(0, 5000)}</pre> :
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3"><FileText aria-hidden="true" className="size-10 text-slate-500" /><span className="text-[10px] font-semibold tracking-[0.12em] text-slate-500">{fileTypeLabel}</span><span className="text-center text-[10px] text-slate-400">{previewText === "" ? "Preview unavailable for this format" : "Preparing file preview…"}</span></div>}
      </div>
      <div className="mb-3 flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5"><p className="min-w-0 truncate text-sm font-semibold" title={fileName}>{fileName}</p>{expiresAt ? <span className="shrink-0 text-[10px] font-semibold text-red-600">({isExpired ? "Expired" : `Expires at ${new Date(expiresAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`})</span> : null}</div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={isExpired || !url} onPointerDown={stopMessageGesture} onClick={(event) => { event.stopPropagation(); openFile(); }} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"><BookOpen aria-hidden="true" className="size-4" />Open</button>
        {url && !isExpired ? <a href={url} download={fileName} onPointerDown={stopMessageGesture} onClick={stopMessageGesture} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"><Download aria-hidden="true" className="size-4" />Download</a> : <button type="button" disabled className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white opacity-40"><Download aria-hidden="true" className="size-4" />{isExpired ? "Expired" : "Loading…"}</button>}
      </div>
    </div>
  );
}

function MessageDeletePanel({ position, isOwnMessage, isPinned, showShareAction, canShareImage, shareDisabledReason, onReact, onCopy, onPin, onEdit, onShare, onDelete, onClose }: { position: { left?: number; right?: number; top: number }; isOwnMessage: boolean; isPinned: boolean; showShareAction: boolean; canShareImage: boolean; shareDisabledReason?: string; onReact: (reaction: "heart" | "laugh" | "like" | "love" | "yum") => void; onCopy: () => void; onPin: () => void; onEdit: () => void; onShare: (expiresInMinutes: number, downloadLimit: number) => Promise<void>; onDelete: () => Promise<void>; onClose: () => void }) {
  const reactionEmojiAssets = {
    laugh: FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "😂"),
    love: FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "😍"),
    yum: FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "😋"),
  };
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [expiresInMinutes, setExpiresInMinutes] = useState(30);
  const [downloadLimit, setDownloadLimit] = useState(1);
  const iconButton = "grid size-8 place-items-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-35";
  return (
    <>
      <div role="toolbar" aria-label="Message actions" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()} style={{ position: "fixed", ...(position.left !== undefined ? { left: position.left } : { right: position.right }), top: position.top, maxWidth: "calc(100vw - 16px)" }} className="z-[100] flex w-max flex-nowrap items-center gap-1 rounded-full border border-border/80 bg-background/95 p-1.5 shadow-[0_5px_16px_rgba(0,0,0,0.24)] backdrop-blur-md">
        <button type="button" aria-label="Heart reaction" title="Heart" className={`${iconButton} text-rose-500 hover:bg-rose-500/10`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onReact("heart"); onClose(); }}><img src={FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "❤️")?.src ?? ""} alt="❤️" draggable={false} className="size-6 object-contain" /></button>
        <button type="button" aria-label="Laugh reaction" title="Laugh" className={`${iconButton} text-amber-500 hover:bg-amber-500/10`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onReact("laugh"); onClose(); }}><img src={reactionEmojiAssets.laugh?.src ?? ""} alt="😂" draggable={false} className="size-6 object-contain" /></button>
        <button type="button" aria-label="Love eyes reaction" title="😍" className={`${iconButton} hover:bg-rose-500/10`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onReact("love"); onClose(); }}><img src={reactionEmojiAssets.love?.src ?? ""} alt="😍" draggable={false} className="size-6 object-contain" /></button>
        <button type="button" aria-label="Yum reaction" title="😋" className={`${iconButton} hover:bg-amber-500/10`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onReact("yum"); onClose(); }}><img src={reactionEmojiAssets.yum?.src ?? ""} alt="😋" draggable={false} className="size-6 object-contain" /></button>
        <button type="button" aria-label="Like reaction" title="Like" className={`${iconButton} text-blue-500 hover:bg-blue-500/10`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onReact("like"); onClose(); }}><img src={FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "👍")?.src ?? ""} alt="👍" draggable={false} className="size-6 object-contain" /></button>
        <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-border" />
        <button type="button" aria-label="Copy message" title="Copy" className={`${iconButton} text-foreground hover:bg-accent`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onCopy(); onClose(); }}><Copy className="size-[18px]" /></button>
        {!isOwnMessage ? <button type="button" aria-label={isPinned ? "Unpin message" : "Pin message"} title={isPinned ? "Unpin" : "Pin"} className={`${iconButton} text-foreground hover:bg-accent`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onPin(); onClose(); }}><Pin className="size-[18px]" /></button> : null}
        {isOwnMessage ? <button type="button" aria-label="Edit message" title="Edit" disabled={deleting || sharing} className={`${iconButton} text-foreground hover:bg-accent`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onEdit(); }}><Pencil className="size-[18px]" /></button> : null}
        {showShareAction ? (
          <button type="button" aria-label="Share image" title={canShareImage ? "Configure public image link" : shareDisabledReason || "This image cannot be shared"} disabled={!canShareImage || sharing || deleting} className={`${iconButton} text-foreground hover:bg-accent`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); setShareError(""); setShareStatus(""); setShareOpen(true); }}>
            <Share2 className="size-[18px]" />
          </button>
        ) : null}
        {isOwnMessage ? <button type="button" aria-label={isPinned ? "Unpin message" : "Pin message"} title={isPinned ? "Unpin" : "Pin"} className={`${iconButton} text-foreground hover:bg-accent`} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onPin(); onClose(); }}><Pin className="size-[18px]" /></button> : null}
        {isOwnMessage ? (
          <button type="button" aria-label="Delete message" title="Delete" disabled={deleting} className={`${iconButton} text-red-500 hover:bg-red-500/10`} onClick={async (event) => {
            event.preventDefault(); event.stopPropagation();
            if (deleting || !window.confirm("Delete this message? This action cannot be undone.")) return;
            setDeleteError(""); setDeleting(true);
            try { await onDelete(); onClose(); }
            catch (error) { setDeleteError(error instanceof Error ? error.message : "Deletion failed. Check the conversation error for details."); }
            finally { setDeleting(false); }
          }}>
            {deleting ? <LoaderCircle className="size-[18px] animate-spin" /> : <Trash2 className="size-[18px]" />}
          </button>
        ) : null}
        {shareStatus ? <p role="status" className="absolute left-1/2 top-full mt-2 w-max -translate-x-1/2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground shadow-lg">{shareStatus}</p> : null}
        {shareError ? <p role="alert" className="absolute left-1/2 top-full mt-2 w-64 -translate-x-1/2 rounded-md border border-destructive/40 bg-background p-2 text-left text-xs text-destructive shadow-lg">{shareError}</p> : null}
        {deleteError ? <p role="alert" className="absolute left-1/2 top-full mt-2 w-64 -translate-x-1/2 rounded-md border border-destructive/40 bg-background p-2 text-left text-xs text-destructive shadow-lg">{deleteError}</p> : null}
      </div>
      <Dialog open={shareOpen} onOpenChange={(open) => { if (!sharing) setShareOpen(open); }}>
        <DialogContent className="max-w-sm">
          <DialogTitle>Share image</DialogTitle>
          <div className="space-y-4">
            <section>
              <p className="mb-2 text-sm font-medium">Link expiration</p>
              <div className="grid grid-cols-4 gap-2">
                {[{ label: "5 min", value: 5 }, { label: "10 min", value: 10 }, { label: "15 min", value: 15 }, { label: "30 min", value: 30 }, { label: "1 hr", value: 60 }, { label: "2 hr", value: 120 }, { label: "4 hr", value: 240 }].map((option) => (
                  <button key={option.value} type="button" aria-pressed={expiresInMinutes === option.value} onClick={() => setExpiresInMinutes(option.value)} className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${expiresInMinutes === option.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-accent"}`}>{option.label}</button>
                ))}
              </div>
            </section>
            <section>
              <p className="mb-2 text-sm font-medium">Download limit</p>
              <div className="grid grid-cols-3 gap-2">
                {[1, 5, 10].map((value) => (
                  <button key={value} type="button" aria-pressed={downloadLimit === value} onClick={() => setDownloadLimit(value)} className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${downloadLimit === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-accent"}`}>{value}</button>
                ))}
              </div>
            </section>
            <p className="text-xs text-muted-foreground">The link expires as soon as either the timer runs out or the download limit is reached.</p>
            {shareError ? <p role="alert" className="text-xs text-destructive">{shareError}</p> : null}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={sharing} onClick={() => setShareOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent">Cancel</button>
              <button type="button" disabled={sharing} onClick={async () => {
                setShareError(""); setSharing(true);
                try { await onShare(expiresInMinutes, downloadLimit); setShareOpen(false); setShareStatus("Public link copied"); window.setTimeout(onClose, 1100); }
                catch (error) { setShareError(error instanceof Error ? error.message : "The image link could not be created."); }
                finally { setSharing(false); }
              }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                {sharing ? <LoaderCircle className="size-4 animate-spin" /> : <Share2 className="size-4" />} Create link
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


function ConversationGalleryThumbnail({ path }: { path: string }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    let fullObjectUrl: string | null = null;
    void downloadImageAttachment(path).then(async (blob) => {
      if (!active) return;
      const bitmap = await createImageBitmap(blob);
      try {
        const scale = Math.min(1, 360 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const thumbnail = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Thumbnail unavailable")), "image/webp", 0.72);
        });
        if (!active) return;
        objectUrl = URL.createObjectURL(thumbnail);
        setImageUrl(objectUrl);
        fullObjectUrl = URL.createObjectURL(blob);
        setFullImageUrl(fullObjectUrl);
      } finally {
        bitmap.close();
      }
    }).catch(() => {
      if (active) setImageUrl(null);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (fullObjectUrl) URL.revokeObjectURL(fullObjectUrl);
    };
  }, [path]);
  return (
    <>
      <button type="button" aria-label="Open shared photo" onClick={() => setViewerOpen(true)} disabled={!imageUrl}
        className="group relative aspect-square overflow-hidden rounded-md bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {imageUrl ? <img src={imageUrl} alt="Shared conversation photo" loading="lazy" className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" /> : <span className="grid h-full w-full place-items-center text-muted-foreground"><ImageIcon className="size-5 opacity-50" /></span>}
      </button>
      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="!fixed !inset-0 !left-0 !top-0 !z-[120] !h-[100dvh] !w-screen !max-w-none !translate-x-0 !translate-y-0 !rounded-none !border-0 !bg-[#EAF4FF] !p-0 [&>button]:hidden">
          <DialogTitle className="sr-only">Shared photo</DialogTitle>
          <div className="flex h-full flex-col items-center justify-center gap-4 p-4">
            <button type="button" onClick={() => setViewerOpen(false)} aria-label="Close image viewer" className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/80 text-slate-800 shadow"><X className="size-5" /></button>
            {fullImageUrl ? <img src={fullImageUrl} alt="Full-size shared conversation photo" className="max-h-[78dvh] max-w-full rounded-md object-contain shadow-xl" /> : <span className="text-sm text-slate-600">Loading photo…</span>}
            <div className="flex items-center gap-3 rounded-full bg-white/90 px-4 py-2 shadow">
              {fullImageUrl ? <a href={fullImageUrl} download={path.split("/").pop() || "shoeless-image"} className="text-sm font-medium text-slate-800">Download</a> : null}
              {fullImageUrl ? <a href={fullImageUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-slate-800">Open image</a> : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ShoeMessageApp() {
  const [screen, setScreen] = useState<Screen>("login");
  const conversationViewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (screen !== "conversation") return;
    const root = conversationViewportRef.current;
    if (!root) return;
    const viewport = window.visualViewport;
    const syncVisualViewport = () => {
      root.style.position = "fixed";
      root.style.top = `${viewport?.offsetTop ?? 0}px`;
      root.style.left = `${viewport?.offsetLeft ?? 0}px`;
      root.style.width = `${viewport?.width ?? window.innerWidth}px`;
      root.style.height = `${viewport?.height ?? window.innerHeight}px`;
    };
    syncVisualViewport();
    viewport?.addEventListener("resize", syncVisualViewport);
    viewport?.addEventListener("scroll", syncVisualViewport);
    window.addEventListener("resize", syncVisualViewport);
    return () => {
      viewport?.removeEventListener("resize", syncVisualViewport);
      viewport?.removeEventListener("scroll", syncVisualViewport);
      window.removeEventListener("resize", syncVisualViewport);
      root.style.position = "";
      root.style.top = "";
      root.style.left = "";
      root.style.width = "";
      root.style.height = "";
    };
  }, [screen]);

  useEffect(() => {
    if (screen !== "catalogue" && screen !== "login") return;

    const html = document.documentElement;
    const body = document.body;
    const previous = {
      htmlCssText: html.style.cssText,
      bodyCssText: body.style.cssText,
    };

    const stopPageMotion = (event: Event) => {
      if (event.cancelable) event.preventDefault();
    };
    const keepViewportAtOrigin = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    };
    const stopKeyboardScroll = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        event.preventDefault();
      }
    };

    html.classList.add("catalogue-scroll-locked", "viewport-scroll-locked");
    body.classList.add("catalogue-scroll-locked", "viewport-scroll-locked");
    html.style.setProperty("position", "fixed", "important");
    html.style.setProperty("inset", "0", "important");
    html.style.setProperty("width", "100%", "important");
    html.style.setProperty("height", "100%", "important");
    html.style.setProperty("overflow", "hidden", "important");
    html.style.setProperty("overscroll-behavior", "none", "important");
    html.style.setProperty("touch-action", "none", "important");
    body.style.setProperty("position", "fixed", "important");
    body.style.setProperty("inset", "0", "important");
    body.style.setProperty("width", "100%", "important");
    body.style.setProperty("height", "100%", "important");
    body.style.setProperty("max-height", "100%", "important");
    body.style.setProperty("margin", "0", "important");
    body.style.setProperty("overflow", "hidden", "important");
    body.style.setProperty("overscroll-behavior", "none", "important");
    body.style.setProperty("touch-action", "none", "important");
    body.style.setProperty("-webkit-overflow-scrolling", "auto", "important");

    document.addEventListener("touchmove", stopPageMotion, { capture: true, passive: false });
    window.addEventListener("touchmove", stopPageMotion, { capture: true, passive: false });
    document.addEventListener("wheel", stopPageMotion, { capture: true, passive: false });
    document.addEventListener("keydown", stopKeyboardScroll, true);
    window.addEventListener("scroll", keepViewportAtOrigin, true);
    window.scrollTo(0, 0);

    return () => {
      document.removeEventListener("touchmove", stopPageMotion, true);
      window.removeEventListener("touchmove", stopPageMotion, true);
      document.removeEventListener("wheel", stopPageMotion, true);
      document.removeEventListener("keydown", stopKeyboardScroll, true);
      window.removeEventListener("scroll", keepViewportAtOrigin, true);
      html.classList.remove("catalogue-scroll-locked", "viewport-scroll-locked");
      body.classList.remove("catalogue-scroll-locked", "viewport-scroll-locked");
      html.style.cssText = previous.htmlCssText;
      body.style.cssText = previous.bodyCssText;
    };
  }, [screen]);
  const [username, setUsername] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginStatus, setLoginStatus] = useState("");
  const [senderId, setSenderId] = useState("");
  const [legacySenderId, setLegacySenderId] = useState("");
  const [activeAccount, setActiveAccount] = useState("");
  const [partnerStatus, setPartnerStatus] = useState("Checking...");
  const [partnerLastSeen, setPartnerLastSeen] = useState<string | null>(null);
  const [conversationSettingsOpen, setConversationSettingsOpen] = useState(false);
  const [creatingUploadLink, setCreatingUploadLink] = useState(false);
  const [uploadLink, setUploadLink] = useState("");
  const [uploadLinkError, setUploadLinkError] = useState("");
  const [conversationInfoSearchOpen, setConversationInfoSearchOpen] = useState(false);
  const [conversationInfoSearch, setConversationInfoSearch] = useState("");
  const [pendingExpiryDeletions, setPendingExpiryDeletions] = useState<PendingExpiryDeletion[]>(() => {
    try {
      const stored = window.localStorage.getItem(PENDING_EXPIRY_DELETIONS_KEY);
      const parsed = stored ? JSON.parse(stored) as unknown : [];
      return Array.isArray(parsed) ? parsed.filter((item): item is PendingExpiryDeletion => Boolean(item && typeof item.messageId === "string" && typeof item.attachmentPath === "string")) : [];
    } catch { return []; }
  });
  const [isRetryingExpiryDeletions, setIsRetryingExpiryDeletions] = useState(false);
  const [expiryDeletionStatus, setExpiryDeletionStatus] = useState("");
  const [conversationSize, setConversationSize] = useState<{
    database_bytes: number;
    attachment_bytes: number;
    total_bytes: number;
  } | null>(null);
  const [conversationSizeLoading, setConversationSizeLoading] = useState(false);
  const [completedIconClicks, setCompletedIconClicks] = useState(0);
  const [messages, setMessages] = useState<ShoeMessageRow[]>([]);
  const [expandedMessageTimeId, setExpandedMessageTimeId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ShoeConversationRow[]>([]);
  const [activeConversationId, setActiveConversationId] = useState("00000000-0000-4000-8000-000000000001");
  const [activeConversationTitle, setActiveConversationTitle] = useState("General");
  const [newConversationTitle, setNewConversationTitle] = useState("");
  const [sharedConversationLoading, setSharedConversationLoading] = useState(false);
  const [sharedConversationError, setSharedConversationError] = useState("");
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [shareLinkError, setShareLinkError] = useState("");
  const messageTapRef = useRef<{ messageId: string; time: number } | null>(null);
  const messageTapTimerRef = useRef<number | null>(null);
  const messageLongPressTimerRef = useRef<number | null>(null);
  const suppressMessageClickRef = useRef(false);
  const [openDeletePanelMessageId, setOpenDeletePanelMessageId] = useState<string | null>(null);
  const [spotlightMessageId, setSpotlightMessageId] = useState<string | null>(null);
  const [deletePanelPosition, setDeletePanelPosition] = useState({ right: 8, top: 8 });

  useEffect(() => {
    if (openDeletePanelMessageId) {
      setSpotlightMessageId(openDeletePanelMessageId);
      return;
    }

    if (!spotlightMessageId) return;
    const timeout = window.setTimeout(() => setSpotlightMessageId(null), 0);
    return () => window.clearTimeout(timeout);
  }, [openDeletePanelMessageId, spotlightMessageId]);

  useEffect(() => {
    if (!openDeletePanelMessageId) return;

    const dismissOutsideMessage = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('[data-message-action-target="true"], [role="toolbar"][aria-label="Message actions"], [role="dialog"]')) return;

      setOpenDeletePanelMessageId(null);
      event.preventDefault();
      event.stopPropagation();
    };

    document.addEventListener("pointerdown", dismissOutsideMessage, true);
    return () => document.removeEventListener("pointerdown", dismissOutsideMessage, true);
  }, [openDeletePanelMessageId]);
  const reactionLocksRef = useRef<Set<string>>(new Set());
  const [reply, setReply] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const replySwipeRef = useRef<{ messageId: string; startX: number; startY: number; active: boolean; offset: number } | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedImageIsNsfw, setSelectedImageIsNsfw] = useState(false);
  const [selectedImageExpiryMinutes, setSelectedImageExpiryMinutes] = useState(10);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const emojiPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!emojiPickerOpen) return;
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !emojiPickerRef.current?.contains(event.target)) {
        setEmojiPickerOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [emojiPickerOpen]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedImagePath, setUploadedImagePath] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);
  const [attachmentError, setAttachmentError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [catalogueError, setCatalogueError] = useState("");
  const [lastSentShoeId, setLastSentShoeId] = useState<number | null>(null);
  const [revealedLoginShoeId, setRevealedLoginShoeId] = useState<number | null>(null);
  const [loginTapProgress, setLoginTapProgress] = useState<{ shoeId: number; count: number } | null>(null);
  const [sentLoginShoeId, setSentLoginShoeId] = useState<number | null>(null);
  const loginStrokeTimerRef = useRef<number | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "live" | "offline">(
    "connecting",
  );
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const messagesRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSenderId(getSenderId("042521"));
  }, []);

  // Opaque links resolve to the original conversation ID; older UUID links remain compatible.
  useEffect(() => {
    const match = window.location.pathname.match(/^\/c\/([0-9a-f]{96}|[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/?$/i);
    if (!match) return;
    const linkValue = match[1];
    let active = true;
    setScreen("share-access");
    setSharedConversationLoading(true);
    setSharedConversationError("");

    void (async () => {
      let conversationId = linkValue;
      if (/^[0-9a-f]{96}$/i.test(linkValue)) {
        const { data, error } = await supabase.rpc("resolve_shoe_conversation_share", {
          p_token: linkValue,
        });
        if (!active) return;
        if (error || !data) {
          setSharedConversationError("This conversation link is invalid or no longer available.");
          setSharedConversationLoading(false);
          return;
        }
        conversationId = data;
      }

      setActiveConversationId(conversationId);
      const { data, error } = await supabase
        .from("shoe_conversations")
        .select("id, title, created_at, created_by")
        .eq("id", conversationId)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        setSharedConversationError("This conversation link is invalid or no longer available.");
      } else {
        setActiveConversationTitle(data.title);
        const requestedAccount = new URLSearchParams(window.location.search).get("as");
        if (requestedAccount === "042521" || requestedAccount === "222222") {
          setActiveAccount(requestedAccount);
          setSenderId(getSenderId(requestedAccount));
          setLegacySenderId(getLegacySenderId(requestedAccount));
          setMessages([]);
          setConversationError("");
          setScreen("conversation");
        }
      }
      setSharedConversationLoading(false);
    })();

    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (loginStrokeTimerRef.current !== null) window.clearTimeout(loginStrokeTimerRef.current);
  }, []);

  function handleLoginShoeTap(shoeId: number) {
    const nextCount = loginTapProgress?.shoeId === shoeId ? loginTapProgress.count + 1 : 1;
    if (nextCount < 10) {
      setLoginTapProgress({ shoeId, count: nextCount });
      return;
    }

    setLoginTapProgress(null);
    setRevealedLoginShoeId(shoeId);
    setSentLoginShoeId(shoeId);
    if (loginStrokeTimerRef.current !== null) window.clearTimeout(loginStrokeTimerRef.current);
    loginStrokeTimerRef.current = window.setTimeout(() => {
      setSentLoginShoeId((current) => current === shoeId ? null : current);
      loginStrokeTimerRef.current = null;
    }, 1400);
  }

  useEffect(() => {
    // Persist last-seen independently of Realtime Presence. This survives app closure
    // and is shared between devices through the database.
    if (screen === "login" || !senderId || !activeAccount) return;

    const partnerAccount = activeAccount === "042521" ? "222222" : "042521";
    let active = true;
    let partnerOnline = false;
    setPartnerStatus("Checking...");

    const writeLastSeen = async () => {
      // The presence row doubles as a persistent read cursor, so only advance it in the conversation.
      if (screen !== "conversation") return;
      const { error } = await supabase.from("shoe_presence").upsert(
        { account_id: activeAccount, last_seen: new Date().toISOString() },
        { onConflict: "account_id" },
      );
      if (error && active) setPartnerStatus("Status unavailable");
    };

    const refreshPartnerStatus = async () => {
      const { data, error } = await supabase
        .from("shoe_presence")
        .select("last_seen")
        .eq("account_id", partnerAccount)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setPartnerLastSeen(null);
        if (!partnerOnline) setPartnerStatus("Status unavailable");
      } else {
        const lastSeen = data?.last_seen ?? null;
        setPartnerLastSeen(lastSeen);
        if (!partnerOnline) setPartnerStatus(formatLastSeen(lastSeen));
      }
    };

    const channel = supabase
      .channel("shoe-presence", { config: { presence: { key: activeAccount } } })
      .on("presence", { event: "sync" }, () => {
        if (!active) return;
        const entries = Object.values(channel.presenceState()).flat() as Array<{ account_id?: string }>;
        partnerOnline = entries.some((entry) => entry.account_id === partnerAccount);
        if (partnerOnline) setPartnerStatus("Active now");
        else void refreshPartnerStatus();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void channel.track({ account_id: activeAccount, sender_id: senderId });
          void writeLastSeen();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          if (active) setPartnerStatus("Status unavailable");
        }
      });

    void refreshPartnerStatus();
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") void writeLastSeen();
    }, 30000);
    const readReceiptRefresh = window.setInterval(() => {
      void refreshPartnerStatus();
    }, 5000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void writeLastSeen();
        void refreshPartnerStatus();
      }
    };
    const handlePageHide = () => { void writeLastSeen(); };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      active = false;
      window.clearInterval(heartbeat);
      window.clearInterval(readReceiptRefresh);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHide);
      void supabase.removeChannel(channel);
    };
  }, [screen, senderId, activeAccount]);

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedImage);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  useEffect(() => {
    if (screen !== "conversations" || !activeAccount) return;
    let active = true;
    void supabase
      .from("shoe_conversations")
      .select("id, title, created_at, created_by")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setCatalogueError("Conversations could not be loaded. Please try again.");
        } else {
          setConversations(data ?? []);
          setCatalogueError("");
        }
      });
    return () => { active = false; };
  }, [screen, activeAccount]);

  useEffect(() => {
    if (screen !== "conversation" || senderId.length === 0) return;

    let active = true;
    setLoadingMessages(true);
    setConversationError("");
    setRealtimeStatus("connecting");

    const refreshConversationSize = async () => {
      const { data, error } = await supabase.rpc("get_shoe_conversation_size");
      if (!active) return;
      if (error || !data?.[0]) {
        setConversationSize(null);
      } else {
        setConversationSize(data[0]);
      }
      setConversationSizeLoading(false);
    };

    setConversationSizeLoading(true);
    void refreshConversationSize();
    const sizeRefreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshConversationSize();
    }, 30000);

    const channel = supabase
      .channel(`shoe-message-feed-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shoe_messages", filter: `conversation_id=eq.${activeConversationId}` },
        (payload) => {
          if (!active) return;
          if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as Partial<ShoeMessageRow>).id;
            if (deletedId) setMessages((current) => current.filter((message) => message.id !== deletedId));
          } else {
            setMessages((current) => mergeMessages(current, [payload.new as ShoeMessageRow]));
          }
        },
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRealtimeStatus("live");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeStatus("offline");
        }
      });

    void supabase
      .from("shoe_messages")
      .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
      .eq("conversation_id", activeConversationId)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setConversationError("The conversation could not be loaded.");
        } else {
          setMessages((current) => mergeMessages(current, data ?? []));
        }
        setLoadingMessages(false);
      });

    return () => {
      active = false;
      window.clearInterval(sizeRefreshInterval);
      void supabase.removeChannel(channel);
    };
  }, [screen, senderId, reloadAttempt, activeConversationId]);

  const lastVisibleMessageIdRef = useRef<string | null>(null);
  const previousScreenRef = useRef<Screen | null>(null);
  const suppressNextAutoScrollRef = useRef(false);

  useEffect(() => {
    const lastVisibleMessage = [...messages].reverse().find((message) => !parseReactionEvent(message) && !parsePinEvent(message) && !isImageShareEvent(message) && !isImageShareDownloadEvent(message) && !message.content.startsWith(PUBLIC_UPLOAD_SESSION_PREFIX) && !message.content.startsWith(PUBLIC_UPLOAD_FILE_PREFIX));
    const nextLastVisibleMessageId = lastVisibleMessage?.id ?? null;
    if (suppressNextAutoScrollRef.current) {
      suppressNextAutoScrollRef.current = false;
      lastVisibleMessageIdRef.current = nextLastVisibleMessageId;
      previousScreenRef.current = screen;
      return;
    }
    const enteringConversation = screen === "conversation" && previousScreenRef.current !== "conversation";
    if (
      nextLastVisibleMessageId &&
      (enteringConversation || nextLastVisibleMessageId !== lastVisibleMessageIdRef.current)
    ) {
      const container = messagesRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    }
    lastVisibleMessageIdRef.current = nextLastVisibleMessageId;
    previousScreenRef.current = screen;
  }, [messages, screen]);

  async function insertMessage(content: string, shoeId: number | null, attachmentPath: string | null = null, replyToId: string | null = null, isNsfw = false, nsfwExpiryMinutes = 10) {
    if (!senderId) {
      if (attachmentPath) setAttachmentError("The image was uploaded, but it could not be attached because your sender session is unavailable. Sign in again and retry.");
      return false;
    }

    try {
      const { data, error } = await supabase
        .from("shoe_messages")
        .insert({ content: encodeReplyContent(content, replyToId, isNsfw), shoe_id: shoeId, sender_id: senderId, attachment_path: attachmentPath, attachment_expires_at: isNsfw && attachmentPath ? new Date(Date.now() + nsfwExpiryMinutes * 60_000).toISOString() : null, conversation_id: activeConversationId })
        .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
        .single();

      if (error || !data) {
        const detail = error?.message ?? "The database returned no saved message record.";
        if (attachmentPath) setAttachmentError(`Image uploaded, but the message record could not be saved: ${detail}`);
        else setConversationError(`Your message could not be saved: ${detail}`);
        return false;
      }
      setMessages((current) => mergeMessages(current, [data]));
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : "An unexpected network or database error occurred.";
      if (attachmentPath) setAttachmentError(`Image uploaded, but the message record could not be saved: ${detail}`);
      else setConversationError(`Your message could not be saved: ${detail}`);
      return false;
    }
  }

  async function updateMessage(messageId: string, content: string) {
    const original = messages.find((item) => item.id === messageId);
    if (!original || (original.sender_id !== senderId && original.sender_id !== legacySenderId && getMessageAccountId(original.sender_id) !== activeAccount)) throw new Error("You can only edit your own messages.");
    const parsed = parseReplyContent(original.content);
    // Keep the original message immutable. An edit is a new event row, just like a reaction.
    // This uses the existing INSERT path instead of relying on UPDATE RLS permissions.
    const { data, error } = await supabase
      .from("shoe_messages")
      .insert({
        content: `${EDIT_EVENT_PREFIX}${JSON.stringify({ messageId, body: content, replyToId: parsed.replyToId })}`,
        shoe_id: null,
        sender_id: senderId,
        attachment_path: null,
        conversation_id: original.conversation_id,
      })
      .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
      .single();
    if (error || !data) throw error ?? new Error("The edit could not be saved.");
    setMessages((current) => mergeMessages(current, [data]));
    setEditingMessageId(null);
  }

  function beginMessageEdit(message: ShoeMessageRow) {
    if (message.sender_id !== senderId && message.sender_id !== legacySenderId && getMessageAccountId(message.sender_id) !== activeAccount) return;
    setReply(parseReplyContent(message.content).body);
    setEditingMessageId(message.id);
    setReplyTargetId(null);
    setOpenDeletePanelMessageId(null);
    setSelectedImage(null);
    setUploadedImagePath(null);
    setAttachmentError("");
  }

  async function copyMessage(message: ShoeMessageRow) {
    const body = parseReplyContent(message.content).body;
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
    } catch {
      setConversationError("Could not copy this message. Clipboard access may be unavailable in this browser.");
    }
  }

  function persistPendingExpiryDeletions(next: PendingExpiryDeletion[]) {
    setPendingExpiryDeletions(next);
    try { window.localStorage.setItem(PENDING_EXPIRY_DELETIONS_KEY, JSON.stringify(next)); } catch { /* best-effort local recovery queue */ }
  }

  async function completeMessageDeletion(messageId: string, attachmentPath: string | null) {
    // Storage removal is idempotent: an empty result can mean an earlier attempt
    // already removed the object, so continue to the message row.
    if (attachmentPath) {
      const { error: storageError } = await supabase.storage.from("shoe-attachments").remove([attachmentPath]);
      if (storageError) throw storageError;
    }

    const original = messages.find((item) => item.id === messageId);
    if (!original) return;
    const alreadyDeleted = messages.some((item) => parseDeleteEvent(item)?.messageId === messageId);
    if (!alreadyDeleted) {
      const { data, error } = await supabase
        .from("shoe_messages")
        .insert({
          content: `${DELETE_EVENT_PREFIX}${JSON.stringify({ messageId })}`,
          shoe_id: null,
          sender_id: senderId,
          attachment_path: null,
          conversation_id: original.conversation_id,
        })
        .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
        .single();
      if (error || !data) throw error ?? new Error("The deletion marker could not be saved.");
      setMessages((current) => mergeMessages(current, [data]));
    }
  }

  async function shareImageAttachment(message: ShoeMessageRow, expiresInMinutes: number, downloadLimit: number) {
    const path = message.attachment_path;
    if (!senderId || !path || !/\.(jpe?g|png|webp)$/i.test(path)) {
      throw new Error("This image is no longer available to share.");
    }
    if (getMessageAccountId(message.sender_id) !== activeAccount) {
      throw new Error("Only your own sent images can be shared.");
    }
    if (parseReplyContent(message.content).isNsfw || path.startsWith("temporary/")) {
      throw new Error("18+ and temporary images cannot receive indefinite public links.");
    }

    const token = window.crypto.randomUUID();
    const { data, error } = await supabase
      .from("shoe_messages")
      .insert({
        content: `${IMAGE_SHARE_EVENT_PREFIX}${token}:${downloadLimit}:${expiresInMinutes}`,
        shoe_id: null,
        sender_id: senderId,
        attachment_path: path,
        attachment_expires_at: new Date(Date.now() + expiresInMinutes * 60_000).toISOString(),
        conversation_id: message.conversation_id,
      })
      .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
      .single();

    if (error || !data) throw error ?? new Error("The public image link could not be created.");
    setMessages((current) => mergeMessages(current, [data]));

    const publicLink = new URL(`/share/${token}`, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(publicLink);
    } catch {
      const manualCopy = window.prompt("Copy this public image link:", publicLink);
      if (manualCopy === null) throw new Error("The link was created, but copying was cancelled.");
    }
  }

  async function deleteMessage(message: ShoeMessageRow) {
    const isOwnMessage = isMessageOwnedByAccount(message, senderId, legacySenderId, activeAccount);
    if (!isOwnMessage) throw new Error("You can only delete your own messages.");
    setConversationError("");
    await completeMessageDeletion(message.id, message.attachment_path);
  }

  async function queueExpiredImageDeletion(message: ShoeMessageRow) {
    const pending = { messageId: message.id, attachmentPath: message.attachment_path ?? "" };
    persistPendingExpiryDeletions([...pendingExpiryDeletions.filter((item) => item.messageId !== message.id), pending]);
    try {
      await completeMessageDeletion(message.id, message.attachment_path);
      persistPendingExpiryDeletions(pendingExpiryDeletions.filter((item) => item.messageId !== message.id));
      setExpiryDeletionStatus("Expired image deletion completed.");
    } catch (error) {
      setExpiryDeletionStatus(error instanceof Error ? error.message : "Deletion could not be completed. Retry from settings.");
      throw error;
    }
  }

  async function retryPendingExpiryDeletions() {
    if (isRetryingExpiryDeletions || pendingExpiryDeletions.length === 0) return;
    setIsRetryingExpiryDeletions(true);
    setExpiryDeletionStatus("");
    const failed: PendingExpiryDeletion[] = [];
    for (const pending of pendingExpiryDeletions) {
      try { await completeMessageDeletion(pending.messageId, pending.attachmentPath || null); }
      catch { failed.push(pending); }
    }
    persistPendingExpiryDeletions(failed);
    setExpiryDeletionStatus(failed.length === 0
      ? "All unfinished image deletions were completed."
      : `${failed.length} deletion${failed.length === 1 ? "" : "s"} still could not be completed. Check the connection or permissions and retry.`);
    setIsRetryingExpiryDeletions(false);
  }

  async function toggleMessagePin(messageId: string) {
    if (!senderId || reactionLocksRef.current.has(`pin:${messageId}`)) return;
    const lockKey = `pin:${messageId}`;
    reactionLocksRef.current.add(lockKey);
    const container = messagesRef.current;
    const savedScrollTop = container?.scrollTop ?? 0;
    const action = getActivePinnedMessageIds(messages).has(messageId) ? "unpin" : "pin";
    try {
      const { data, error } = await supabase.from("shoe_messages").insert({ content: `${PIN_EVENT_PREFIX}${action}:${messageId}`, shoe_id: null, sender_id: senderId, attachment_path: null, conversation_id: activeConversationId }).select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id").single();
      if (error || !data) setConversationError("The message pin could not be updated. Please try again.");
      else {
        suppressNextAutoScrollRef.current = true;
        setMessages((current) => mergeMessages(current, [data]));
        requestAnimationFrame(() => {
          if (container && messagesRef.current === container) container.scrollTop = savedScrollTop;
          requestAnimationFrame(() => {
            if (container && messagesRef.current === container) container.scrollTop = savedScrollTop;
          });
        });
      }
    } catch {
      setConversationError("The message pin could not be updated. Please try again.");
    } finally { reactionLocksRef.current.delete(lockKey); }
  }

  async function toggleMessageReaction(messageId: string, reactionType: "heart" | "laugh" | "like" | "love" | "yum") {
    // Lock per message so rapid taps cannot create competing reaction events.
    const lockKey = messageId;
    if (!senderId || reactionLocksRef.current.has(lockKey)) return;
    reactionLocksRef.current.add(lockKey);
    const currentReaction = getActiveReactions(messages).find(
      (reaction) => reaction.message_id === messageId && reaction.sender_id === activeAccount,
    )?.reaction;
    // Tapping the active reaction removes it; choosing another replaces it.
    const action = currentReaction === reactionType ? `un${reactionType}` : reactionType;

    try {
      const { data, error } = await supabase
        .from("shoe_messages")
        .insert({
          content: `${REACTION_EVENT_PREFIX}${action}:${messageId}`,
          shoe_id: null,
          sender_id: senderId,
          attachment_path: null,
          conversation_id: activeConversationId,
        })
        .select("id, content, shoe_id, sender_id, created_at, attachment_path, attachment_expires_at, conversation_id")
        .single();

      if (error || !data) {
        setConversationError("The reaction could not be updated. Please try again.");
      } else {
        setMessages((current) => mergeMessages(current, [data]));
      }
    } catch {
      setConversationError("The reaction could not be updated. Please try again.");
    } finally {
      reactionLocksRef.current.delete(lockKey);
    }
  }

  function startReplySwipe(messageId: string, isOwnMessage: boolean, event: React.PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    // Capture immediately; update the dragged element directly so pointer movement
    // does not rerender the entire conversation on every frame.
    replySwipeRef.current = { messageId, startX: event.clientX, startY: event.clientY, active: false, offset: 0 };
    event.currentTarget.style.transition = "none";
    event.currentTarget.style.willChange = "transform";
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture may be unavailable */ }
  }
  function moveReplySwipe(messageId: string, isOwnMessage: boolean, event: React.PointerEvent<HTMLDivElement>) {
    const gesture = replySwipeRef.current;
    if (!gesture || gesture.messageId !== messageId) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.active && Math.abs(dx) > 4 && Math.abs(dx) > Math.abs(dy) * 1.05) {
      gesture.active = true;
      endMessageLongPress();
    }
    if (gesture.active) {
      event.preventDefault();
      gesture.offset = Math.max(-104, Math.min(104, dx));
      event.currentTarget.style.transform = `translate3d(${gesture.offset}px, 0, 0)`;
    }
  }
  function endReplySwipe(messageId: string, event: React.PointerEvent<HTMLDivElement>) {
    const gesture = replySwipeRef.current;
    if (gesture?.messageId === messageId && gesture.active && Math.abs(gesture.offset) >= 58) {
      setReplyTargetId(messageId);
      setOpenDeletePanelMessageId(null);
      setExpandedMessageTimeId(null);
    }
    replySwipeRef.current = null;
    const element = event.currentTarget;
    element.style.transition = "transform 160ms cubic-bezier(.2,.8,.2,1)";
    element.style.transform = "translate3d(0, 0, 0)";
    element.style.willChange = "auto";
    endMessageLongPress();
  }

  function openMessageDeletePanel(messageId: string, isOwnMessage: boolean, target: HTMLElement) {
    const messageRect = target.getBoundingClientRect();
    const panelHeight = 56;
    // Received-message controls align left; sent-message controls align right.
    const horizontalPosition = isOwnMessage
      ? { right: Math.max(8, window.innerWidth - messageRect.right) }
      : { left: Math.max(8, messageRect.left) };
    const spaceBelow = window.innerHeight - messageRect.bottom;
    const placeAbove = spaceBelow < panelHeight + 12 && messageRect.top >= panelHeight + 12;
    const preferredTop = placeAbove ? messageRect.top - panelHeight - 8 : messageRect.bottom + 8;
    const top = Math.max(8, Math.min(window.innerHeight - panelHeight - 8, preferredTop));
    setDeletePanelPosition({ ...horizontalPosition, top });
    setOpenDeletePanelMessageId(messageId);
  }

  function startMessageLongPress(messageId: string, isOwnMessage: boolean, event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.currentTarget;
    if (messageLongPressTimerRef.current !== null) window.clearTimeout(messageLongPressTimerRef.current);
    messageLongPressTimerRef.current = window.setTimeout(() => {
      suppressMessageClickRef.current = true;
      if (messageTapRef.current?.messageId === messageId) {
        messageTapRef.current = null;
        if (messageTapTimerRef.current !== null) window.clearTimeout(messageTapTimerRef.current);
        messageTapTimerRef.current = null;
      }
      openMessageDeletePanel(messageId, isOwnMessage, target);
      messageLongPressTimerRef.current = null;
    }, 550);
  }

  function endMessageLongPress() {
    if (messageLongPressTimerRef.current !== null) {
      window.clearTimeout(messageLongPressTimerRef.current);
      messageLongPressTimerRef.current = null;
    }
  }

  function handleMessageTap(messageId: string) {
    if (suppressMessageClickRef.current) {
      suppressMessageClickRef.current = false;
      return;
    }

    const now = Date.now();
    const previousTap = messageTapRef.current;

    // A second tap within the recognition window cancels the pending single-tap action.
    if (previousTap?.messageId === messageId && now - previousTap.time <= 280) {
      if (messageTapTimerRef.current !== null) window.clearTimeout(messageTapTimerRef.current);
      messageTapTimerRef.current = null;
      messageTapRef.current = null;
      void toggleMessageReaction(messageId, "heart");
      return;
    }

    // A tap on another message starts a fresh recognition window.
    if (messageTapTimerRef.current !== null) window.clearTimeout(messageTapTimerRef.current);
    messageTapRef.current = { messageId, time: now };
    messageTapTimerRef.current = window.setTimeout(() => {
      if (messageTapRef.current?.messageId === messageId && messageTapRef.current.time === now) {
        messageTapRef.current = null;
        setExpandedMessageTimeId((current) => current === messageId ? null : messageId);
      }
      messageTapTimerRef.current = null;
    }, 280);
  }

  async function handleShoeClick(shoeId: number) {
    if (isSending || !senderId) return;
    setIsSending(true);
    setCatalogueError("");
    // Only the numeric shoe code is sent to Supabase. The phrase stays in this device's local dictionary.
    const sent = await insertMessage(String(shoeId), shoeId);
    setIsSending(false);

    if (sent) {
      setLastSentShoeId(shoeId);
      window.setTimeout(() => setLastSentShoeId(null), 1200);
    } else {
      setCatalogueError("That selection could not be sent. Please try again.");
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = username.trim();
    if (!content || !senderId || isSending) return;

    // Keep the original access-code login while using all other input as a message.
    if (isAllowedUsername(content)) {
      setActiveAccount(content);
      setSenderId(getSenderId(content));
      setLegacySenderId(getLegacySenderId(content));
      setLoginError("");
      setLoginStatus("");
      setCompletedIconClicks(0);
      setScreen("catalogue");
      return;
    }

    setIsSending(true);
    setLoginError("");
    setLoginStatus("");
    const sent = await insertMessage(content, null);
    setIsSending(false);

    if (sent) {
      // Keep the message in the input so another click sends it again as a new row.
      setLoginStatus("Message sent.");
    } else {
      setLoginError("Your message could not be sent. Please try again.");
    }
  }

  function handleShoeIconClick() {
    const next = advanceRevealClick(completedIconClicks);
    setCompletedIconClicks(next.completedClicks);
    if (next.reveal) setScreen("conversations");
  }

  function enterSharedConversation(accountId: string) {
    setActiveAccount(accountId);
    setSenderId(getSenderId(accountId));
    setLegacySenderId(getLegacySenderId(accountId));
    setMessages([]);
    setConversationError("");
    setScreen("conversation");
  }

  async function createPublicUploadLink() {
    if (!senderId || creatingUploadLink) return;
    setCreatingUploadLink(true);
    setUploadLinkError("");
    setUploadLink("");
    try {
      const token = crypto.randomUUID();
      const { error } = await supabase.from("shoe_messages").insert({
        content: `${PUBLIC_UPLOAD_SESSION_PREFIX}${token}`,
        shoe_id: null,
        sender_id: senderId,
        attachment_path: null,
        conversation_id: activeConversationId,
      });
      if (error) throw error;
      const link = `${window.location.origin}/upload/${token}`;
      setUploadLink(link);
      try {
        await navigator.clipboard.writeText(link);
        setUploadLinkError("Upload link copied. It accepts one file up to 50 MB and expires after 24 hours.");
      } catch {
        setUploadLinkError("Link created. Copy the link shown below. It accepts one file up to 50 MB and expires after 24 hours.");
      }
    } catch (error) {
      setUploadLinkError(error instanceof Error ? error.message : "The upload link could not be created.");
    } finally {
      setCreatingUploadLink(false);
    }
  }

  async function copyConversationLink(accountId: "042521" | "222222") {
    setShareLinkError("");
    setShareLinkCopied(false);
    const { data: token, error } = await supabase.rpc("create_shoe_conversation_share", {
      p_conversation_id: "bb25b79f-53ec-4718-9e41-add8ab3d7b26",
    });
    if (error || !token) {
      setShareLinkError("Could not create a private conversation link. Please try again.");
      return;
    }
    const link = `${window.location.origin}/c/${token}?as=${accountId}`;
    try {
      await navigator.clipboard.writeText(link);
      setShareLinkCopied(true);
      window.setTimeout(() => setShareLinkCopied(false), 1800);
    } catch {
      setShareLinkError("The private link was created, but copying failed. Please try again.");
    }
  }

  function openConversation(conversation: ShoeConversationRow) {
    setActiveConversationId(conversation.id);
    setActiveConversationTitle(conversation.title);
    setMessages([]);
    setConversationError("");
    setScreen("conversation");
  }

  async function createConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newConversationTitle.trim();
    if (!title || !activeAccount) return;
    const { data, error } = await supabase
      .from("shoe_conversations")
      .insert({ title, created_by: activeAccount })
      .select("id, title, created_at, created_by")
      .single();
    if (error || !data) {
      setCatalogueError("A new conversation could not be created. Please try again.");
      return;
    }
    setNewConversationTitle("");
    setConversations((current) => [data, ...current]);
    openConversation(data);
  }

  function chooseImage(file: File | null) {
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setAttachmentError("Files must be 50 MB or smaller.");
      return;
    }
    if (file.type.startsWith("image/")) {
      const validationError = validateImageFile(file);
      if (validationError) { setAttachmentError(validationError); return; }
    } else if (!file.type && !/\.(pdf|zip|docx?|xlsx?|pptx?|txt|csv|mp3|m4a|wav|ogg|webm)$/i.test(file.name)) {
      setAttachmentError("This file type is not supported.");
      return;
    }
    setSelectedImage(file);
    setSelectedImageIsNsfw(false);
    setUploadedImagePath(null);
    setAttachmentError("");
  }

  function handleImageSelection(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.item(0) ?? null;
    event.currentTarget.value = "";
    chooseImage(file);
  }

  function handleComposerPaste(event: ClipboardEvent<HTMLFormElement>) {
    const imageItem = Array.from(event.clipboardData.items).find(
      (item) => item.kind === "file" && item.type.startsWith("image/"),
    );
    const file = imageItem?.getAsFile();
    if (file) {
      event.preventDefault();
      chooseImage(file);
    }
  }

  function handleComposerDrop(event: DragEvent<HTMLFormElement>) {
    event.preventDefault();
    chooseImage(event.dataTransfer.files.item(0));
  }

  async function startAudioRecording() {
    setRecordingError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("Audio recording is not supported by this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) audioChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        const extension = type.includes("mp4") ? "m4a" : "webm";
        const audioFile = new File(audioChunksRef.current, `voice-message-${Date.now()}.${extension}`, { type });
        stream.getTracks().forEach((track) => track.stop());
        chooseImage(audioFile);
        setIsRecording(false);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setRecordingError("Microphone access was denied or unavailable.");
    }
  }

  function stopAudioRecording() {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  }

  function insertEmoji(emoji: string) {
    setReply((current) => current + emoji);
  }

  async function sendThumbsUp() {
    if (!senderId || isSending) return;
    setIsSending(true);
    const sent = await insertMessage("👍", null, null);
    setIsSending(false);
    if (!sent) setConversationError("Your message could not be sent. Please try again.");
  }

  async function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = reply.trim();
    if ((!content && !selectedImage) || !senderId || isSending) return;
    if (editingMessageId) {
      if (!content) return;
      setIsSending(true);
      setConversationError("");
      try {
        await updateMessage(editingMessageId, content);
        setReply("");
      } catch (error) {
        setConversationError(error instanceof Error ? error.message : "Your message could not be edited.");
      } finally {
        setIsSending(false);
      }
      return;
    }

    setIsSending(true);
    setConversationError("");
    setAttachmentError("");

    let attachmentPath = uploadedImagePath;
    if (selectedImage && !attachmentPath) {
      try {
        attachmentPath = selectedImage.type.startsWith("image/")
          ? await uploadImageAttachment(selectedImage)
          : await uploadConversationAttachment(selectedImage);
        setUploadedImagePath(attachmentPath);
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Unknown upload error.";
        setAttachmentError(`Upload failed: ${detail}`);
        setIsSending(false);
        return;
      }
    }

    const fallbackContent = selectedImage?.type.startsWith("audio/") ? "Audio message" : selectedImage?.type.startsWith("image/") ? "Image attachment" : "File attachment";
    const sent = await insertMessage(content || fallbackContent, null, attachmentPath, replyTargetId, Boolean(selectedImage?.type.startsWith("image/") && selectedImageIsNsfw), selectedImageExpiryMinutes);
    setIsSending(false);

    if (sent) {
      setReply("");
      setReplyTargetId(null);
      setEditingMessageId(null);
      setSelectedImage(null);
      setSelectedImageIsNsfw(false);
      setUploadedImagePath(null);
      setAttachmentError("");
    } else if (selectedImage && !attachmentError) {
      setAttachmentError("The image could not be sent because the message could not be saved. Check your connection and retry.");
    } else if (!selectedImage) {
      setConversationError("Your message could not be sent. Please try again.");
    }
  }

  const { deletedMessageIds, visibleMessages, visibleMessageById, reactions, reactionsByMessageId, pinnedMessageIds } = useMemo(() => {
    const deletedIds = new Set<string>();
    const latestEditByMessageId = new Map<string, ReturnType<typeof parseEditEvent>>();
    for (const eventRow of messages) {
      const deleteEvent = parseDeleteEvent(eventRow);
      if (deleteEvent) deletedIds.add(deleteEvent.messageId);
      const editEvent = parseEditEvent(eventRow);
      if (editEvent) latestEditByMessageId.set(editEvent.messageId, editEvent);
    }
    const visible = messages
      .filter((message) => !parseReactionEvent(message) && !parsePinEvent(message) && !parseEditEvent(message) && !parseDeleteEvent(message) && !isImageShareEvent(message) && !isImageShareDownloadEvent(message))
      .map((message) => {
        if (deletedIds.has(message.id)) return { ...message, content: "Deleted a message", shoe_id: null, attachment_path: null, attachment_expires_at: null };
        const editEvent = latestEditByMessageId.get(message.id);
        return editEvent ? { ...message, content: encodeReplyContent(editEvent.body, editEvent.replyToId) } : message;
      });
    const byId = new Map(visible.map((message) => [message.id, message]));
    const activeReactions = getActiveReactions(messages);
    const reactionsById = new Map<string, typeof activeReactions>();
    for (const reaction of activeReactions) {
      const group = reactionsById.get(reaction.message_id);
      if (group) group.push(reaction);
      else reactionsById.set(reaction.message_id, [reaction]);
    }
    return {
      deletedMessageIds: deletedIds,
      visibleMessages: visible,
      visibleMessageById: byId,
      reactions: activeReactions,
      reactionsByMessageId: reactionsById,
      pinnedMessageIds: getActivePinnedMessageIds(messages),
    };
  }, [messages]);
  const conversationPartnerName = activeAccount === "222222" ? "MAMI" : "DADI";
  const formattedConversationSize = conversationSize
    ? formatBytes(conversationSize.total_bytes)
    : conversationSizeLoading
      ? "Calculating…"
      : "Unavailable";
  const latestOwnMessage = [...visibleMessages].reverse().find((message) => getMessageAccountId(message.sender_id) === activeAccount) ?? null;
  const partnerReadTimestamp = partnerLastSeen ? new Date(partnerLastSeen).getTime() : Number.NaN;
  const latestOwnMessageSeen = Boolean(
    latestOwnMessage &&
    Number.isFinite(partnerReadTimestamp) &&
    new Date(latestOwnMessage.created_at).getTime() <= partnerReadTimestamp
  );


  if (screen === "conversation" && conversationSettingsOpen) {
    const conversationPhotos = [...visibleMessages]
      // Image uploads use UUID-based paths; older image records may not retain
      // a recognizable filename extension. Generic files are isolated under files/.
      .filter((message) => Boolean(message.attachment_path && !message.attachment_path.startsWith("files/")))
      .reverse();
    return (
      <div className="flex h-dvh flex-col bg-background text-foreground">
        <header className="relative flex h-12 shrink-0 items-center border-b border-border px-4">
          <Button type="button" variant="ghost" size="icon" aria-label="Back to conversation" title="Back" className="-ml-2 size-9 text-muted-foreground" onClick={() => setConversationSettingsOpen(false)}>
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Button>
          <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-sm font-semibold">Chat info</span>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <section className="px-5 pb-5 pt-8 text-center">
            <img
              src={PROFILE_IMAGES[activeAccount === "222222" ? "042521" : "222222"]}
              alt={conversationPartnerName}
              className="mx-auto size-28 rounded-full object-cover shadow-sm"
            />
            <h1 className="mt-5 text-2xl font-bold tracking-tight">{conversationPartnerName}</h1>
          </section>

          <section className="mx-auto w-full max-w-xl px-5 pb-6">
            <div className="grid grid-cols-5 gap-3">
              <button type="button" onClick={() => document.getElementById("conversation-settings-details")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="flex min-w-0 flex-col items-center gap-2 rounded-xl py-2 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-14 place-items-center rounded-full bg-muted"><Gear aria-hidden="true" className="size-6" /></span>
                <span className="text-xs font-medium">Settings</span>
              </button>
              <button type="button" onClick={() => setConversationInfoSearchOpen((value) => !value)} className="flex min-w-0 flex-col items-center gap-2 rounded-xl py-2 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-14 place-items-center rounded-full bg-muted"><Search aria-hidden="true" className="size-6" /></span>
                <span className="text-xs font-medium">Search</span>
              </button>
            </div>
            {conversationInfoSearchOpen ? (
              <div className="mt-3 space-y-2">
                <Input autoFocus value={conversationInfoSearch} onChange={(event) => setConversationInfoSearch(event.target.value)} placeholder="Search words in this conversation…" aria-label="Search conversation messages" />
                {conversationInfoSearch.trim() ? (
                  <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-border p-2">
                    {visibleMessages.filter((message) => parseReplyContent(message.content).body.toLowerCase().includes(conversationInfoSearch.trim().toLowerCase())).slice(-30).reverse().map((message) => (
                      <div key={message.id} className="rounded-md bg-muted/50 px-3 py-2">
                        <p className="line-clamp-3 text-sm">{parseReplyContent(message.content).body || (message.attachment_path ? "Image attachment" : "Message")}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{new Date(message.created_at).toLocaleString()}</p>
                      </div>
                    ))}
                    {visibleMessages.filter((message) => parseReplyContent(message.content).body.toLowerCase().includes(conversationInfoSearch.trim().toLowerCase())).length === 0 ? <p className="px-2 py-3 text-center text-xs text-muted-foreground">No matching messages.</p> : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="mx-auto w-full max-w-xl px-5 pb-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Photos</h2>
              <span className="text-xs text-muted-foreground">{conversationPhotos.length}</span>
            </div>
            {conversationPhotos.length > 0 ? (
              <div className="grid grid-cols-3 gap-1.5">
                {conversationPhotos.map((message) => (
                  <ConversationGalleryThumbnail key={message.id} path={message.attachment_path!} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">Photos shared in this conversation will appear here.</div>
            )}
          </section>

          <section id="conversation-settings-details" className="mx-auto w-full max-w-xl space-y-4 border-t border-border px-5 py-6">
            <h2 className="text-sm font-semibold">Conversation settings</h2>
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3 text-sm">
              <span className="text-muted-foreground">Talking to</span>
              <span className="font-medium">{conversationPartnerName}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted-foreground">Last active</span>
              <span className="font-medium">{partnerStatus}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted-foreground">Connection</span>
              <span className="font-medium capitalize">{realtimeStatus}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted-foreground">Conversation storage</span>
              <span className="font-medium tabular-nums">{formattedConversationSize}</span>
            </div>
            {conversationSize ? (
              <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
                <span>Database · Attachments</span>
                <span className="tabular-nums">{formatBytes(conversationSize.database_bytes)} · {formatBytes(conversationSize.attachment_bytes)}</span>
              </div>
            ) : null}
            <div className="space-y-2 border-t border-border pt-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Public file upload</p>
                <p className="text-xs text-muted-foreground">Create a private upload session link that anyone can use to send you one file without opening this conversation.</p>
                <Button type="button" className="w-full" disabled={creatingUploadLink} onClick={() => void createPublicUploadLink()}>
                  {creatingUploadLink ? <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" /> : <Plus aria-hidden="true" className="mr-2 size-4" />}
                  Generate new upload link
                </Button>
                {uploadLink ? (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-2">
                    <span className="min-w-0 flex-1 break-all text-xs">{uploadLink}</span>
                    <Button type="button" size="icon" variant="outline" aria-label="Copy upload link" onClick={() => void navigator.clipboard.writeText(uploadLink)}>
                      <Copy aria-hidden="true" className="size-4" />
                    </Button>
                  </div>
                ) : null}
                {uploadLinkError ? <p role="status" className="text-xs text-muted-foreground">{uploadLinkError}</p> : null}
              </div>
            </div>
            <div className="space-y-3 border-t border-border pt-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Expired image deletion recovery</p>
                <p className="text-xs text-muted-foreground">{pendingExpiryDeletions.length === 0 ? "No unfinished deletions." : `${pendingExpiryDeletions.length} unfinished deletion${pendingExpiryDeletions.length === 1 ? "" : "s"} saved on this device.`}</p>
                <Button type="button" variant="outline" size="sm" disabled={pendingExpiryDeletions.length === 0 || isRetryingExpiryDeletions} onClick={() => void retryPendingExpiryDeletions()}>
                  {isRetryingExpiryDeletions ? <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" /> : <RefreshCw aria-hidden="true" className="mr-2 size-4" />}
                  Retry unfinished deletions
                </Button>
                {expiryDeletionStatus ? <p role="status" className="text-xs text-muted-foreground">{expiryDeletionStatus}</p> : null}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">MAMI link</p>
                <p className="text-xs text-muted-foreground">Opens this conversation automatically as MAMI.</p>
                <Button type="button" variant="outline" className="w-full" onClick={() => void copyConversationLink("042521")}><Copy aria-hidden="true" className="mr-2 size-4" />Copy MAMI link</Button>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">DADI link</p>
                <p className="text-xs text-muted-foreground">Opens this conversation automatically as DADI.</p>
                <Button type="button" variant="outline" className="w-full" onClick={() => void copyConversationLink("222222")}><Copy aria-hidden="true" className="mr-2 size-4" />Copy DADI link</Button>
              </div>
            </div>
            {shareLinkError ? <p role="alert" className="text-xs text-destructive">{shareLinkError}</p> : null}
            <p className="text-xs text-muted-foreground">Anyone with this link can open this conversation. Keep it private if you do not want others reading or sending messages here.</p>
            <p className="text-xs text-muted-foreground">Measures the shoe_messages table allocation (including indexes and TOAST) plus the stored bytes of images actually attached to conversation messages. Unreferenced bucket files and shared Supabase overhead are excluded.</p>
          </section>
        </main>
      </div>
    );
  }

  if (screen === "share-access") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
        <section className="w-full max-w-sm space-y-5 rounded-sm border border-border bg-card p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Shoeshoe / shared link</p>
            <h1 className="mt-2 text-2xl font-medium"> {activeConversationTitle || "Conversation"} </h1>
            <p className="mt-2 text-sm text-muted-foreground">This link opens the conversation directly. Choose which name to use when sending messages; this is not an account login.</p>
          </div>
          {sharedConversationLoading ? <p role="status" className="text-sm text-muted-foreground">Opening conversation…</p> : null}
          {sharedConversationError ? <p role="alert" className="text-sm text-destructive">{sharedConversationError}</p> : null}
          {!sharedConversationLoading && !sharedConversationError ? (
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" onClick={() => enterSharedConversation("042521")}>Continue as MAMI</Button>
              <Button type="button" variant="outline" onClick={() => enterSharedConversation("222222")}>Continue as DADI</Button>
            </div>
          ) : null}
        </section>
      </main>
    );
  }

  if (screen === "login") {
    return (
      <main className="login-page fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-background text-foreground">
        <div className="grid h-full min-h-0 grid-rows-[38%_62%] overflow-hidden lg:grid-cols-[1.12fr_0.88fr] lg:grid-rows-1">
          <section
            aria-label="Shoeshoe footwear collection"
            className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden border-b border-border bg-[#f2f0eb] px-4 py-2 sm:px-5 lg:min-h-0 lg:border-b-0 lg:border-r lg:px-10 lg:py-6"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.95),rgba(242,240,235,0.2)_68%)]" />
            <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center">
              <div className="mb-3 flex w-full items-center justify-between gap-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#77736d] sm:mb-5 sm:text-[10px]">
                <span>Footwear / daily collection</span>
                <span>Est. 2025</span>
              </div>
              <div className="relative w-full">
                <ul className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Eight message shoes">
                  {SHOE_MESSAGES.map((shoe) => (
                    <li key={shoe.shoeId} className="flex min-h-0 min-w-0 flex-col">
                      <button
                        type="button"
                        aria-label={`Shoe ${shoe.shoeId}`}
                        aria-pressed={revealedLoginShoeId === shoe.shoeId}
                        onClick={() => handleLoginShoeTap(shoe.shoeId)}
                        className={`group block w-full overflow-hidden rounded-sm border bg-white/70 p-1.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#77736d] sm:p-2 ${sentLoginShoeId === shoe.shoeId ? "border-2 border-red-500 shadow-[0_0_0_1px_rgba(239,68,68,0.35)]" : "border-[#d9d5ce] hover:border-[#aaa49a]"}`}
                      >
                        <img
                          src={SHOE_IMAGE}
                          alt={`Shoe ${shoe.shoeId}`}
                          width={1280}
                          height={1280}
                          loading="eager"
                          decoding="async"
                          className="aspect-square w-full object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="mt-1 block text-center text-[8px] font-semibold uppercase tracking-[0.12em] text-[#77736d] sm:text-[9px]">
                          Shoe {String(shoe.shoeId).padStart(2, "0")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex min-h-10 items-center justify-center border-t border-[#d9d5ce] px-2 pt-2 text-center">
                  {revealedLoginShoeId === null ? (
                    <span aria-hidden="true" className="block h-3" />
                  ) : (
                    <p role="status" className="text-xs font-medium text-[#34312d] sm:text-sm">
                      {SHOE_MESSAGES.find((shoe) => shoe.shoeId === revealedLoginShoeId)?.text}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#d9d5ce] pt-3 text-[9px] font-medium uppercase tracking-[0.16em] text-[#77736d] sm:mt-4 sm:pt-4 sm:text-[10px]">
                <span>Everyday essentials</span>
                <span>Explore the collection</span>
              </div>
            </div>
          </section>

          <section className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden px-4 py-2 sm:px-8 sm:py-4 lg:min-h-0 lg:px-10 lg:py-6 xl:px-16">
            <div className="w-full max-w-sm">
              <div className="mb-3 text-center sm:mb-4 lg:mb-7">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  Private messages / personal space
                </p>
                <h1 className="mt-3 text-4xl font-semibold lowercase tracking-tight sm:text-5xl">shoeshoe</h1>
                <p className="mt-3 text-sm text-muted-foreground">A quieter place for the things we share.</p>
              </div>

              <form
                className="space-y-3 border border-border bg-card p-4 shadow-sm sm:space-y-4 sm:p-6 lg:p-8"
                onSubmit={handleLogin}
              >
                <div>
                  <p className="text-sm font-medium">Account access</p>
                  <p className="mt-1 text-sm text-muted-foreground">Enter your account access code to continue.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="username">
                    Email
                  </label>
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="off"
                    placeholder="Account access code"
                    maxLength={2000}
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      setLoginStatus("");
                      setLoginError("");
                    }}
                    aria-invalid={loginError.length > 0}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="password">
                    Password
                  </label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                  />
                </div>

                {loginError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {loginError}
                  </p>
                ) : null}
                {loginStatus ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    {loginStatus}
                  </p>
                ) : null}

                <Button className="w-full" type="submit" disabled={!username.trim() || !senderId || isSending}>
                  {isSending ? "Sending…" : "Login"}
                </Button>
              </form>
              <p className="mt-2 text-center text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Shoeshoe · Private by design
              </p>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (screen === "catalogue") {
    return (
      <div className="catalogue-screen fixed inset-0 h-[100dvh] min-h-0 w-screen touch-none overflow-hidden overscroll-none bg-background text-foreground">
        <div className="mx-auto flex h-full min-h-0 max-w-7xl flex-col overflow-hidden px-4 sm:px-7 lg:px-10">
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-border">
            <div className="min-w-0"><span className="text-lg font-semibold lowercase tracking-normal">shoeshoe</span></div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              aria-label="Shoe icon"
              title="Shoe"
              onClick={handleShoeIconClick}
            >
              <Footprints aria-hidden="true" className="size-5" strokeWidth={1.7} />
            </Button>
          </header>

          <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pb-3 pt-3 sm:pt-4">
            <div className="mb-3 flex shrink-0 items-end justify-between gap-4 sm:mb-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Everyday / canvas
                </p>
                <h1 className="mt-2 text-2xl font-medium sm:text-3xl">Checkerboard classics</h1>
              </div>
              <p className="shrink-0 pb-1 text-sm text-muted-foreground">08 styles</p>
            </div>

            <ul className="grid min-h-0 min-w-0 flex-1 grid-cols-2 grid-rows-4 gap-x-3 gap-y-2 overflow-hidden sm:grid-cols-3 sm:grid-rows-3 sm:gap-x-5 lg:grid-cols-4 lg:grid-rows-2">
              {SHOE_MESSAGES.map((shoe) => (
                <li key={shoe.shoeId} className="grid min-h-0 min-w-0 grid-rows-[minmax(0,1fr)_auto] overflow-hidden">
                  <Button
                    type="button"
                    variant="ghost"
                    className="group relative h-full min-h-0 w-full overflow-hidden rounded-sm border border-border bg-card p-0 shadow-none hover:bg-card"
                    aria-label={`Send ${shoe.text}`}
                    disabled={isSending || !senderId}
                    onClick={() => void handleShoeClick(shoe.shoeId)}
                  >
                    <img
                      src={SHOE_IMAGE}
                      alt={activeAccount === "222222" ? "Dadi" : "Mami"}
                      width={1280}
                      height={1280}
                      loading="eager"
                      decoding="async"
                      className="h-full max-h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                    {lastSentShoeId === shoe.shoeId ? (
                      <span className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <Check aria-hidden="true" className="size-4" />
                      </span>
                    ) : null}
                  </Button>
                  <p className="mt-1 shrink-0 text-[10px] font-medium text-muted-foreground sm:text-xs">
                    Style {String(shoe.shoeId).padStart(2, "0")}
                  </p>
                </li>
              ))}
            </ul>

            {catalogueError ? (
              <p role="alert" className="mt-5 text-sm text-destructive">
                {catalogueError}
              </p>
            ) : null}
            <p className="sr-only" role="status" aria-live="polite">
              {lastSentShoeId === null ? "" : "Message sent."}
            </p>
          </main>
        </div>
      </div>
    );
  }

  if (screen === "conversations") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-3xl px-4 sm:px-7">
          <header className="flex h-12 items-center justify-between border-b border-border">
            <Button type="button" variant="ghost" size="sm" className="-ml-2 gap-2 px-2 text-muted-foreground" onClick={() => setScreen("catalogue")}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Catalogue
            </Button>
            <span className="text-sm font-semibold">Conversations</span>
            <span className="w-16" />
          </header>
          <main className="space-y-6 pb-12 pt-8">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Shoeshoe / messages</p>
              <h1 className="mt-2 text-2xl font-medium sm:text-3xl">Choose a conversation</h1>
              <p className="mt-2 text-sm text-muted-foreground">Open an existing thread or start a fresh one.</p>
            </div>
            <form onSubmit={(event) => void createConversation(event)} className="flex gap-2">
              <Input
                value={newConversationTitle}
                onChange={(event) => setNewConversationTitle(event.target.value)}
                placeholder="Name your new conversation"
                maxLength={80}
                aria-label="New conversation name"
                className="h-11 bg-card"
              />
              <Button type="submit" className="h-11 shrink-0" disabled={!newConversationTitle.trim()}>
                New conversation
              </Button>
            </form>
            {catalogueError ? <p role="alert" className="text-sm text-destructive">{catalogueError}</p> : null}
            <div className="space-y-2">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => openConversation(conversation)}
                  className="flex w-full items-center justify-between gap-4 rounded-sm border border-border bg-card px-4 py-4 text-left transition-colors hover:bg-accent"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{conversation.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(conversation.created_at))}</span>
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground">›</span>
                </button>
              ))}
              {conversations.length === 0 && !catalogueError ? (
                <p className="rounded-sm border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No conversations yet. Create the first one above.</p>
              ) : null}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={conversationViewportRef} className="relative flex h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-cover bg-center bg-no-repeat text-foreground"
      style={{ backgroundImage: "url(/80956773dc9a4189484608b8011aec7a.jpg)" }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-background/55 backdrop-blur-[1px]" />
      <button
        type="button"
        aria-label="Close message actions"
        aria-hidden={!openDeletePanelMessageId}
        tabIndex={openDeletePanelMessageId ? 0 : -1}
        onClick={() => setOpenDeletePanelMessageId(null)}
        className={`absolute inset-0 z-20 cursor-default ${openDeletePanelMessageId ? "pointer-events-auto" : "pointer-events-none"}`}
        style={{
          backgroundColor: openDeletePanelMessageId ? "rgb(0 0 0 / 0.10)" : "rgb(0 0 0 / 0)",
          opacity: openDeletePanelMessageId ? 1 : 0,
          backdropFilter: openDeletePanelMessageId ? "blur(6px)" : "none",
          WebkitBackdropFilter: openDeletePanelMessageId ? "blur(6px)" : "none",
          // Opening may animate; closing removes every overlay effect immediately.
          transition: openDeletePanelMessageId
            ? "opacity 180ms ease-out, background-color 180ms ease-out"
            : "none",
        }}
      />
      <div className="relative mx-auto flex h-full min-h-0 w-full min-w-0 max-w-3xl flex-col overflow-x-hidden px-4 sm:px-7">
        <header className="relative z-10 flex h-12 shrink-0 items-center justify-between border-b-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Back to conversations"
            title="Back"
            className="-ml-2 size-9 text-muted-foreground"
            onClick={() => setScreen("conversations")}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Button>
          <div className="pointer-events-none absolute left-1/2 flex max-w-[55%] -translate-x-1/2 items-center gap-2.5">
            <img
              src={PROFILE_IMAGES[activeAccount === "222222" ? "042521" : "222222"]}
              alt=""
              aria-hidden="true"
              className="size-8 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-border/70"
            />
            <span className="truncate text-sm font-semibold">{conversationPartnerName}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mr-2 size-9 text-muted-foreground"
            aria-label="Conversation settings"
            title="Conversation settings"
            onClick={() => setConversationSettingsOpen(true)}
          >
            <Gear aria-hidden="true" className="size-4" />
          </Button>
        </header>
        <div aria-hidden="true" className={`pointer-events-none relative z-30 h-0 shrink-0 transition-[filter] duration-200 ${openDeletePanelMessageId ? "blur-[6px]" : ""}`}>
          <div className="absolute left-1/2 top-0 h-px w-screen -translate-x-1/2 bg-[#171717]" />
          <div className="absolute left-1/2 top-px h-3 w-screen -translate-x-1/2 bg-gradient-to-b from-black/25 via-black/10 to-transparent" />
        </div>

        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden pt-0">
          {(visibleMessages.length > 0 || loadingMessages || conversationError) ? (
          <div
            ref={messagesRef}
            role="log"
            aria-label="Conversation messages"
            aria-live="polite"
            className="-mr-8 flex min-h-0 w-[calc(100%+2rem)] flex-1 flex-col gap-0 overflow-y-auto overscroll-contain pl-3 pr-8 pb-10 pt-5"
          >
            {loadingMessages && visibleMessages.length === 0 ? (
              <p className="m-auto text-sm text-muted-foreground">Loading conversation…</p>
            ) : null}

            {visibleMessages.map((message, index) => {
              const messageDay = getMessageDayKey(message.created_at);
              const previousMessage = index > 0 ? visibleMessages[index - 1] : null;
              const nextMessage = index < visibleMessages.length - 1 ? visibleMessages[index + 1] : null;
              const previousDay = previousMessage ? getMessageDayKey(previousMessage.created_at) : null;
              const startsNewDay = messageDay !== previousDay;
              const messageAccountId = getMessageAccountId(message.sender_id);
              const previousMessageAccountId = previousMessage
                ? getMessageAccountId(previousMessage.sender_id)
                : null;
              const nextMessageAccountId = nextMessage
                ? getMessageAccountId(nextMessage.sender_id)
                : null;
              const isOwnMessage = isMessageOwnedByAccount(message, senderId, legacySenderId, activeAccount);
              // Sender UUIDs are device-local. Group by account identity, never device UUID.
              const sameSenderAsPrevious = previousMessageAccountId === messageAccountId;
              const elapsedSincePrevious = previousMessage
                ? new Date(message.created_at).getTime() - new Date(previousMessage.created_at).getTime()
                : Number.POSITIVE_INFINITY;
              const withinSequenceWindow = elapsedSincePrevious >= 0 && elapsedSincePrevious <= 30_000;
              const continuesSequence = !startsNewDay && sameSenderAsPrevious && withinSequenceWindow;
              const elapsedUntilNext = nextMessage
                ? new Date(nextMessage.created_at).getTime() - new Date(message.created_at).getTime()
                : Number.POSITIVE_INFINITY;
              const continuesIntoNext = Boolean(
                nextMessage &&
                getMessageDayKey(nextMessage.created_at) === messageDay &&
                nextMessageAccountId === messageAccountId &&
                elapsedUntilNext >= 0 &&
                elapsedUntilNext <= 30_000
              );
              const bubbleTailClass = continuesSequence
                ? continuesIntoNext ? "rounded-tr-md rounded-br-md" : "rounded-tr-md"
                : continuesIntoNext ? "rounded-br-md" : "rounded-br-md";
              const showReceivedAvatar = !isOwnMessage && !continuesSequence;
              const isDeletedMessage = deletedMessageIds.has(message.id);
              const parsedReply = parseReplyContent(message.content);
              const displayedText = message.shoe_id !== null ? SHOE_MESSAGES.find((shoe) => shoe.shoeId === message.shoe_id)?.text ?? "Unknown shoe code" : parsedReply.body;
              const quotedMessage = parsedReply.replyToId ? visibleMessageById.get(parsedReply.replyToId) ?? null : null;
              const quotedBody = quotedMessage ? parseReplyContent(quotedMessage.content).body : "";
              const isImageOnlyMessage = message.attachment_path !== null && parsedReply.body === "Image attachment";
              const isEmojiOnlyMessage = !message.attachment_path && displayedText.trim().length > 0 && /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D\u20E3\p{Emoji_Modifier}\s]+$/u.test(displayedText.trim());
              const isDocumentAttachmentMessage = Boolean(message.attachment_path && !/\.(jpe?g|png|webp|mp3|m4a|wav|ogg|webm)$/i.test(message.attachment_path));
              const isExpiredDocumentAttachmentMessage = Boolean(!message.attachment_path && message.attachment_expires_at && displayedText === "File attachment");
              const messageReactions = reactionsByMessageId.get(message.id) ?? [];
              const isPinned = pinnedMessageIds.has(message.id);
              const ownHeart = messageReactions.some((reaction) => reaction.sender_id === activeAccount && reaction.reaction === "heart");
              const heartingAccounts = new Set(messageReactions.filter((reaction) => reaction.reaction === "heart").map((reaction) => getMessageAccountId(reaction.sender_id)));
              const isMutualHeart = heartingAccounts.size >= 2;
              return (
                <div key={message.id} className={`${continuesSequence ? "mt-1 space-y-1" : index === 0 ? "space-y-1" : "mt-5 space-y-1"}`}>
                  {startsNewDay ? (
                    <div className="flex items-center gap-3" aria-label={formatMessageDay(message.created_at)}>
                      <span aria-hidden="true" className="h-px flex-1 bg-border" />
                      <time dateTime={message.created_at} className="shrink-0 rounded-full border border-border bg-background px-3 py-1 text-[10px] font-medium tracking-wide text-muted-foreground">
                        {formatMessageDay(message.created_at)}
                      </time>
                      <span aria-hidden="true" className="h-px flex-1 bg-border" />
                    </div>
                  ) : null}
                  <article
                  style={isOwnMessage && isImageOnlyMessage ? { justifyContent: "flex-end", position: "relative", ...(spotlightMessageId === message.id ? { zIndex: 30 } : {}) } : undefined}
                  className={`relative flex w-full items-end gap-2 ${spotlightMessageId === message.id ? "z-30" : ""} ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  {showReceivedAvatar ? (
                    <img
                      src={PROFILE_IMAGES[messageAccountId] ?? SHOE_IMAGE}
                      alt=""
                      width={48}
                      height={48}
                      loading="lazy"
                      className="size-9 shrink-0 bg-transparent object-contain"
                    />
                  ) : !isOwnMessage ? (
                    <span aria-hidden="true" className="size-9 shrink-0" />
                  ) : null}
                  <div
                    style={{ width: "fit-content", maxWidth: "82%", marginLeft: isOwnMessage ? "auto" : 0, marginRight: isOwnMessage ? 0 : "auto", display: "flex", flexDirection: "column", alignItems: isOwnMessage ? "flex-end" : "flex-start" }}
                    className={`w-fit max-w-[82%] ${!isOwnMessage ? "mr-auto" : "ml-auto"}`}>

                    {!isDeletedMessage && quotedMessage ? <div className={`relative z-0 mb-1.5 w-fit max-w-full rounded-xl border-l-[3px] px-3 py-2 text-left shadow-sm ${getMessageAccountId(quotedMessage.sender_id) === activeAccount ? "border-blue-300 bg-blue-100/95 text-blue-900" : "border-slate-300 bg-white/95 text-slate-700"}`}><p className={`text-[10px] font-semibold ${getMessageAccountId(quotedMessage.sender_id) === activeAccount ? "text-blue-700" : "text-slate-600"}`}>{getMessageAccountId(quotedMessage.sender_id) === activeAccount ? "You" : getMessageAccountId(quotedMessage.sender_id)}</p><p className={`line-clamp-2 break-words text-xs ${getMessageAccountId(quotedMessage.sender_id) === activeAccount ? "text-blue-900" : "text-slate-700"}`}>{quotedMessage.attachment_path ? (/\.(jpe?g|png|webp)$/i.test(quotedMessage.attachment_path) ? "Photo" : "File attachment") : renderFluentEmojiText(quotedBody)}</p></div> : null}
                    <div
                      style={{ width: "fit-content", maxWidth: "100%", touchAction: "pan-y", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", transform: "translate3d(0, 0, 0)", transition: "transform 160ms cubic-bezier(.2,.8,.2,1)", ...(isOwnMessage && isImageOnlyMessage ? { display: "flex", justifyContent: "flex-end", marginLeft: "auto", marginRight: 0 } : {}) }}
                      data-message-action-target={openDeletePanelMessageId === message.id ? "true" : undefined}
                      className={`relative z-10 touch-pan-y select-none shadow-none transition-shadow duration-200 ease-out [&_*]:select-none [&_*]:[-webkit-touch-callout:none] ${quotedMessage ? "-mt-3 opacity-90" : ""} ${spotlightMessageId === message.id ? "shadow-[0_5px_14px_rgba(0,0,0,0.62)]" : ""} ${isPinned && !isImageOnlyMessage ? "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border-2 after:border-red-500 after:content-['']" : ""} ${isImageOnlyMessage ? (isOwnMessage ? "ml-auto w-fit max-w-full rounded-none bg-transparent p-0 text-white" : "mr-auto w-fit max-w-full rounded-none bg-transparent p-0 text-white") : isEmojiOnlyMessage ? "w-fit max-w-full rounded-none bg-transparent p-0 text-inherit" : ((isDocumentAttachmentMessage && isOwnMessage) || isExpiredDocumentAttachmentMessage) ? `${isOwnMessage ? "ml-auto" : "mr-auto"} w-fit max-w-full rounded-none bg-transparent p-0 text-slate-800` : `rounded-3xl px-3 py-2.5 ${isOwnMessage ? `${bubbleTailClass} bg-blue-600 text-white` : `${continuesSequence ? continuesIntoNext ? "rounded-tl-md rounded-bl-md" : "rounded-tl-md" : "rounded-bl-md"} bg-slate-100 text-slate-800 dark:bg-slate-200 dark:text-slate-900`}`}`}
                      onPointerDown={(event) => { if (isDeletedMessage) return; if (isImageOnlyMessage && !(event.target instanceof Element && event.target.closest("[data-message-image-hitbox]"))) return; startReplySwipe(message.id, isOwnMessage, event); startMessageLongPress(message.id, isOwnMessage, event); }}
                      onPointerMove={(event) => { if (!isDeletedMessage) moveReplySwipe(message.id, isOwnMessage, event); }}
                      onPointerUp={(event) => { if (!isDeletedMessage) endReplySwipe(message.id, event); }}
                      onPointerLeave={() => { if (!isDeletedMessage && !replySwipeRef.current?.active) endMessageLongPress(); }}
                      onPointerCancel={(event) => { if (!isDeletedMessage) endReplySwipe(message.id, event); }}
                      onContextMenu={(event) => { if (isImageOnlyMessage && !(event.target instanceof Element && event.target.closest("[data-message-image-hitbox]"))) return; event.preventDefault(); if (!isDeletedMessage) openMessageDeletePanel(message.id, isOwnMessage, event.currentTarget); }}
                      onSelectStart={(event) => event.preventDefault()}
                      onCopy={(event) => event.preventDefault()}
                      onCut={(event) => event.preventDefault()}
                      onDragStart={(event) => event.preventDefault()}
                      onClick={() => { if (!isDeletedMessage) handleMessageTap(message.id); }}
                    >
                      {isPinned ? <img src={FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === "📌")?.src ?? ""} alt="Pinned message" draggable={false} className="pointer-events-none absolute -right-2.5 -top-3 z-[70] size-7 -rotate-12 object-contain drop-shadow-md" /> : null}
                      {!isDeletedMessage && openDeletePanelMessageId === message.id ? createPortal(
                        <MessageDeletePanel position={deletePanelPosition} isOwnMessage={isOwnMessage} isPinned={isPinned} showShareAction={isOwnMessage && isImageOnlyMessage} canShareImage={!parsedReply.isNsfw && !message.attachment_path?.startsWith("temporary/")} shareDisabledReason={parsedReply.isNsfw ? "18+ images cannot be shared indefinitely" : message.attachment_path?.startsWith("temporary/") ? "Temporary images cannot be shared indefinitely" : undefined} onReact={(reaction) => void toggleMessageReaction(message.id, reaction)} onCopy={() => void copyMessage(message)} onPin={() => void toggleMessagePin(message.id)} onEdit={() => beginMessageEdit(message)} onShare={(expiresInMinutes, downloadLimit) => shareImageAttachment(message, expiresInMinutes, downloadLimit)} onDelete={() => deleteMessage(message)} onClose={() => setOpenDeletePanelMessageId(null)} />,
                        document.body,
                      ) : null}
                      {isDeletedMessage ? <p className={`py-1 text-sm italic ${isOwnMessage ? "text-blue-100" : "text-muted-foreground"}`}>Deleted a message</p> : message.attachment_path ? (
                        <>
                          {/\.(jpe?g|png|webp)$/i.test(message.attachment_path)
                            ? <MessageAttachmentImage path={message.attachment_path} isNsfw={parsedReply.isNsfw} isOwnMessage={isOwnMessage} isPinned={isPinned} createdAt={message.created_at} expiresAt={message.attachment_expires_at} onExpire={() => queueExpiredImageDeletion(message)} onDoubleTap={() => void toggleMessageReaction(message.id, "heart")} />
                            : <MessageAttachmentFile path={message.attachment_path} isOwnMessage={isOwnMessage} expiresAt={message.attachment_expires_at} />}
                          
                        </>
                      ) : message.attachment_expires_at ? (
                        <div className="my-1 w-[264px] max-w-full rounded-2xl border border-slate-200 bg-white p-3 text-left text-slate-800 shadow-sm">
                          <div className="mb-3 flex h-36 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 px-4 text-center shadow-[inset_0_0_18px_rgba(15,23,42,0.38)]">
                            <FileText aria-hidden="true" className="size-9 text-slate-400" />
                            <span className="text-[10px] font-bold tracking-[0.14em] text-red-600">FILE EXPIRED</span>
                            <span className="text-[11px] text-slate-500">This attachment is no longer available.</span>
                          </div>
                          <p className="mb-3 text-sm font-semibold">File attachment <span className="text-[10px] font-semibold text-red-600">(Expired)</span></p>
                          <div className="grid grid-cols-2 gap-2">
                            <button type="button" disabled className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-400 opacity-50"><BookOpen aria-hidden="true" className="size-4" />Open</button>
                            <button type="button" disabled className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2 text-xs font-semibold text-white opacity-40"><Download aria-hidden="true" className="size-4" />Expired</button>
                          </div>
                        </div>
                      ) : null}
                      {!isDeletedMessage && !isImageOnlyMessage && !(isOwnMessage && isDocumentAttachmentMessage) && !isExpiredDocumentAttachmentMessage ? (
                        <p style={{ display: "block", width: "100%", textAlign: "left", direction: "ltr" }} className={`whitespace-pre-wrap break-words text-left ${isEmojiOnlyMessage ? "text-[130%]" : "text-sm"}`}>{renderFluentEmojiText(displayedText.replace(/^[\t ]+/gm, ""), isEmojiOnlyMessage)}</p>
                      ) : null}
                      {!isDeletedMessage && messageReactions.length > 0 ? (
                        <div className="absolute bottom-[5px] right-[-3px] z-[60] flex translate-y-1/2 items-center gap-1">
                          {(["heart", "laugh", "love", "yum", "like"] as const).map((reactionType) => {
                            const matching = messageReactions.filter((reaction) => reaction.reaction === reactionType);
                            if (matching.length === 0) return null;
                            const own = matching.some((reaction) => reaction.sender_id === activeAccount);
                            const emojiReaction = reactionType === "laugh" ? "😂" : reactionType === "love" ? "😍" : reactionType === "yum" ? "😋" : null;
                            const emojiAsset = emojiReaction ? FLUENT_EMOJI_ASSETS.find(({ emoji }) => emoji === emojiReaction) : null;
                            const icon = reactionType === "heart" ? <Heart aria-hidden="true" className="size-2.5" fill={own ? "currentColor" : "none"} /> : reactionType === "like" ? <ThumbsUp aria-hidden="true" className="size-2.5" fill={own ? "currentColor" : "none"} /> : <img src={emojiAsset?.src ?? ""} alt={emojiReaction ?? ""} draggable={false} className="size-4 object-contain" />;
                            const tone = reactionType === "heart" || reactionType === "love" ? "text-rose-600 border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/80 dark:text-rose-300" : reactionType === "laugh" || reactionType === "yum" ? "text-amber-600 border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/80 dark:text-amber-300" : "text-blue-600 border-blue-300 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/80 dark:text-blue-300";
                            return <button key={reactionType} type="button" aria-label={`${own ? "Remove" : "Add"} ${reactionType} reaction`} onClick={(event) => { event.stopPropagation(); void toggleMessageReaction(message.id, reactionType); }} className={`inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full border px-1 shadow-sm transition-colors ${tone}`}>
                              <span className="relative inline-flex items-center justify-center">{icon}{matching.length > 1 && !(reactionType === "heart" && isMutualHeart) ? <span className="ml-0.5 text-[9px] font-semibold">{matching.length}</span> : null}{reactionType === "heart" && isMutualHeart ? <span aria-label="Both participants reacted" className="absolute -right-1.5 -top-1.5 border-0 bg-transparent p-0 shadow-none text-[8px] font-extrabold leading-none text-rose-600 dark:text-rose-300">2</span> : null}</span>
                            </button>;
                          })}
                        </div>
                      ) : null}
                    </div>
                    {isOwnMessage && message.id === latestOwnMessage?.id ? (
                      <span aria-label={latestOwnMessageSeen ? "Seen" : "Sent"} title={latestOwnMessageSeen ? "Seen" : "Sent"} className={`mt-1 inline-flex items-center justify-end gap-0.5 ${latestOwnMessageSeen ? "text-blue-500" : "text-muted-foreground"}`}>
                        <Check aria-hidden="true" className="size-3" />
                        {latestOwnMessageSeen ? <Check aria-hidden="true" className="-ml-2 size-3" /> : null}
                      </span>
                    ) : null}
                  </div>
                  </article>
                  {expandedMessageTimeId === message.id ? (
                    <div className={`mt-1 flex ${isOwnMessage ? "justify-end pr-1" : "justify-start pl-[2.75rem]"}`}>
                      <time dateTime={message.created_at} className="block text-[10px] leading-4 text-muted-foreground">
                        {formatTime(message.created_at)}
                      </time>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {conversationError ? (
              <div className="m-auto flex flex-col items-center gap-3 text-center">
                <p role="alert" className="text-sm text-destructive">
                  {conversationError}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReloadAttempt((current) => current + 1)}
                >
                  Try again
                </Button>
              </div>
            ) : null}
          </div>
          ) : null}

          <form
            className="w-full min-w-0 shrink-0 space-y-1 px-0 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1"
            onSubmit={(event) => void handleReplySubmit(event)}
            onPaste={handleComposerPaste}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleComposerDrop}
          >
            <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose from gallery" className="sr-only" onChange={(event) => { setSelectedImageIsNsfw(false); handleImageSelection(event); }} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" aria-label="Take a photo" className="sr-only" onChange={(event) => { setSelectedImageIsNsfw(false); handleImageSelection(event); }} />
            <input ref={fileInputRef} type="file" aria-label="Attach a file" className="sr-only" onChange={handleImageSelection} />
            {replyTargetId ? (() => { const target = visibleMessageById.get(replyTargetId); if (!target) return null; const targetBody = parseReplyContent(target.content).body; const targetPreview = target.attachment_path ? (/\.(jpe?g|png|webp)$/i.test(target.attachment_path) ? "Photo" : "File attachment") : targetBody; return <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-800/90 px-3 py-2 text-white/80"><div className="min-w-0 flex-1 border-l-[3px] border-[#a9bbff]/80 pl-2 opacity-75"><p className="text-[10px] font-semibold">{getMessageAccountId(target.sender_id) === activeAccount ? "You" : getMessageAccountId(target.sender_id)}</p><p className="truncate text-xs">{targetPreview}</p></div><button type="button" aria-label="Cancel reply" onClick={() => setReplyTargetId(null)} className="grid size-7 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10"><X className="size-4" /></button></div>; })() : null}
            {selectedImage ? <div aria-hidden={!selectedImageIsNsfw} className="w-fit max-w-full overflow-hidden transition-[max-height,opacity,transform,filter,margin] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none" style={{ maxHeight: selectedImageIsNsfw ? "48px" : "0px", opacity: selectedImageIsNsfw ? 1 : 0, transform: selectedImageIsNsfw ? "translateY(0) scale(1)" : "translateY(12px) scale(.94)", filter: selectedImageIsNsfw ? "blur(0px)" : "blur(9px)", marginBottom: selectedImageIsNsfw ? "0.25rem" : "0px", pointerEvents: selectedImageIsNsfw ? "auto" : "none" }}><div className="overflow-hidden"><div className="flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-full border border-amber-400/25 bg-slate-900/90 px-2 py-1.5 shadow-md" aria-label="18 plus image expiry duration">{[{ label: "10 minutes", value: 10 }, { label: "20 minutes", value: 20 }, { label: "30 minutes", value: 30 }, { label: "1hr", value: 60 }, { label: "2hr", value: 120 }, { label: "3hr", value: 180 }].map((option) => <button key={option.value} type="button" aria-pressed={selectedImageExpiryMinutes === option.value} disabled={isSending || !selectedImageIsNsfw} onClick={() => setSelectedImageExpiryMinutes(option.value)} className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors disabled:opacity-40 ${selectedImageExpiryMinutes === option.value ? "border-amber-300 bg-amber-300 text-slate-950" : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10"}`}>{option.label}</button>)}</div></div></div> : null}
            {selectedImage ? (
              <div className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-full border border-white/10 bg-slate-800/95 py-2 pl-2.5 pr-2.5 text-white shadow-lg">
                {previewUrl && selectedImage.type.startsWith("image/") ? (
                  <img
                    src={previewUrl}
                    alt="Selected image preview"
                    width={44}
                    height={44}
                    className={`size-11 shrink-0 rounded-full object-cover ring-1 ring-white/15 transition-[filter] duration-300 ${selectedImageIsNsfw ? "blur-md" : ""}`}
                  />
                ) : (
                  <div className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-[#a9bbff]">
                    {selectedImage.type.startsWith("audio/") ? <Mic className="size-5" /> : <Paperclip className="size-5" />}
                  </div>
                )}
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="text-xs font-semibold">{selectedImage.type.startsWith("audio/") ? "Audio ready to send" : selectedImage.type.startsWith("image/") ? "Image ready to send" : "File ready to send"}</p>
                  <p className="truncate text-[11px] text-white/60">{selectedImage.name}</p>
                </div>
                <button type="button" aria-label="Change attachment" title="Change attachment" disabled={isSending} onClick={() => imageInputRef.current?.click()} className="grid size-8 shrink-0 place-items-center rounded-full text-[#a9bbff] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40">
                  <RefreshCw aria-hidden="true" className="size-4" />
                </button>
                {selectedImage.type.startsWith("image/") ? <button type="button" aria-pressed={selectedImageIsNsfw} aria-label={selectedImageIsNsfw ? "Disable 18+ image warning" : "Mark image as 18+"} title="Mark as 18+ sensitive image" disabled={isSending} onClick={() => setSelectedImageIsNsfw((value) => { if (value) setSelectedImageExpiryMinutes(10); return !value; })} className={`grid h-8 min-w-9 shrink-0 place-items-center rounded-full border px-2 text-[11px] font-bold transition-colors disabled:opacity-40 ${selectedImageIsNsfw ? "border-amber-400/60 bg-amber-400/15 text-amber-300" : "border-white/15 text-white/65 hover:bg-white/10 hover:text-white"}`}>+18</button> : null}
                <button
                  type="button"
                  aria-label="Remove selected attachment"
                  disabled={isSending}
                  onClick={() => {
                    setSelectedImage(null);
                    setSelectedImageIsNsfw(false);
                    setPreviewUrl(null);
                    setUploadedImagePath(null);
                    setAttachmentError("");
                  }}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
                {isSending ? (
                  <div role="progressbar" aria-label="Uploading attachment" aria-valuetext="Upload in progress" className="absolute inset-x-4 bottom-0 h-1 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-2/5 rounded-full bg-[#a9bbff] animate-pulse" />
                  </div>
                ) : null}
              </div>
            ) : null}
            {attachmentError ? (
              <div className="flex items-center justify-between gap-3 text-xs text-destructive">
                <p role="alert">{attachmentError}</p>
                {selectedImage ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSending}
                    onClick={() => void handleReplySubmit(new Event("submit") as unknown as FormEvent<HTMLFormElement>)}
                  >
                    Retry
                  </Button>
                ) : null}
              </div>
            ) : null}
            {isSending && selectedImage ? <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle aria-hidden="true" className="size-3 animate-spin" /> Uploading attachment…</p> : null}
            {recordingError ? <p role="alert" className="text-xs text-destructive">{recordingError}</p> : null}
            <div className="flex w-full min-w-0 items-center gap-0.5 rounded-xl border border-white/10 bg-slate-900/95 px-1.5 py-1.5 shadow-sm">
              <button type="button" aria-label="Attach a file" disabled={isSending || !senderId} onClick={() => fileInputRef.current?.click()} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]"><Plus className="size-5" /></button>
              <button type="button" aria-label="Open camera" disabled={isSending || !senderId} onClick={() => cameraInputRef.current?.click()} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]"><Camera className="size-5" /></button>
              <button type="button" aria-label="Open gallery" disabled={isSending || !senderId} onClick={() => imageInputRef.current?.click()} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]"><ImageIcon className="size-5" /></button>
              <button type="button" aria-label={isRecording ? "Stop recording" : "Record audio"} disabled={isSending || !senderId} onClick={() => isRecording ? stopAudioRecording() : void startAudioRecording()} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]">{isRecording ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}</button>
              <div className="relative flex h-10 min-w-0 flex-1 items-center rounded-full bg-black px-3">
                <span aria-hidden="true" className="pointer-events-none absolute left-3 right-9 top-1/2 -translate-y-1/2 overflow-hidden whitespace-pre text-[13px] leading-normal text-white">{reply ? renderFluentEmojiText(reply) : null}</span><Input aria-label={editingMessageId ? "Edit message" : "Write a message"} name="message" value={reply} onChange={(event) => setReply(event.target.value)} placeholder={editingMessageId ? "Edit message…" : isRecording ? "Recording audio…" : "Message"} autoComplete="off" maxLength={2000} className="relative z-10 h-9 min-w-0 flex-1 border-0 bg-transparent px-0 text-[13px] text-transparent caret-white shadow-none placeholder:text-white/65 focus-visible:ring-0" />
                <button type="button" aria-label={editingMessageId ? "Cancel edit" : "Open emoji list"} onClick={() => editingMessageId ? (setEditingMessageId(null), setReply("")) : setEmojiPickerOpen((open) => !open)} className="ml-1 grid size-7 shrink-0 place-items-center text-[#a9bbff]">{editingMessageId ? <X className="size-5" /> : <Smile className="size-5" />}</button>
                {emojiPickerOpen && !editingMessageId ? <div ref={emojiPickerRef} role="dialog" aria-label="Emoji picker" className="absolute bottom-full right-0 z-50 mb-3 grid max-h-64 w-64 grid-cols-8 gap-1 overflow-y-auto rounded-xl border border-border bg-background p-2 shadow-xl">{FLUENT_EMOJI_ASSETS.map(({ emoji, src }) => <button key={emoji} type="button" aria-label={`Insert ${emoji}`} title={emoji} onClick={() => insertEmoji(emoji)} className="grid size-8 place-items-center rounded hover:bg-accent"><img src={optimizeEmojiImage(src)} alt="" aria-hidden="true" draggable={false} className="size-7 object-contain" loading="lazy" /></button>)}</div> : null}
              </div>
              {reply.trim() || selectedImage ? <button type="submit" aria-label="Send message" disabled={isSending || !senderId} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]">{isSending ? <LoaderCircle className="size-5 animate-spin" /> : <Send className="size-5" />}</button> : <button type="button" aria-label="Send thumbs up" disabled={isSending || !senderId} onClick={() => void sendThumbsUp()} className="grid size-8 shrink-0 place-items-center text-[#a9bbff]"><ThumbsUp className="size-5 fill-current" /></button>}
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}