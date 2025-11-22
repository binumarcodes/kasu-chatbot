import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Image,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import * as SpeechRecognition from "expo-speech-recognition";
import { faq } from "../data/faq";

interface ChatMessage {
  id: string;
  text: string;
  sender: "me" | "bot";
  time: string;
}

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [listening, setListening] = useState(false);

  // Load messages
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("chatHistory");
        if (saved) setMessages(JSON.parse(saved));
      } catch (err) {
        console.log("Load error:", err);
      }
    })();
  }, []);

  // Save chat history
  useEffect(() => {
    if (messages.length === 0) return;
    AsyncStorage.setItem("chatHistory", JSON.stringify(messages));
  }, [messages]);

  // Bot reply matching
  const getBotReply = (userMessage: string) => {
    const lower = userMessage.toLowerCase();
    for (let item of faq) {
      if (item.keywords.some((key: string) => lower.includes(key))) {
        return item.answer;
      }
    }
    return "Sorry, I don’t have an answer for that yet. 🙏";
  };

  const getTime = () =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Send text
  const sendMessage = (msg?: string) => {
    const text = msg || input;
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      text,
      sender: "me",
      time: getTime(),
    };

    setMessages((prev) => [userMsg, ...prev]);
    setInput("");

    setIsTyping(true);
    setTimeout(() => {
      const botText = getBotReply(text);

      const botMsg: ChatMessage = {
        id: Date.now().toString(),
        text: botText,
        sender: "bot",
        time: getTime(),
      };

      setMessages((prev) => [botMsg, ...prev]);
      Speech.speak(botText, { language: "en-US" }); // 🔊 bot speaks
      setIsTyping(false);
    }, 1000);
  };

  // 🎤 Start voice recognition
  const startListening = async () => {
    const available = await SpeechRecognition.isCountingAvailableAsync();
    if (!available) {
      alert("Speech recognition not supported on this device.");
      return;
    }

    setListening(true);

    SpeechRecognition.start({
      locale: "en-US",
      interimResults: false,
      onResult: (result) => {
        setListening(false);
        sendMessage(result); // auto send
      },
      onError: (err) => {
        console.log("Speech error:", err);
        setListening(false);
      },
    });
  };

  const stopListening = () => {
    SpeechRecognition.stop();
    setListening(false);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <View
      style={[
        styles.messageRow,
        item.sender === "me" ? styles.rowRight : styles.rowLeft,
      ]}
    >
      {item.sender === "bot" && (
        <Image
          source={{ uri: "https://img.icons8.com/fluency/48/bot.png" }}
          style={styles.avatar}
        />
      )}

      <View style={[styles.message, item.sender === "me" ? styles.me : styles.bot]}>
        <Text style={styles.messageText}>{item.text}</Text>
        <Text style={styles.time}>{item.time}</Text>
      </View>

      {item.sender === "me" && (
        <Image
          source={{
            uri: "https://img.icons8.com/fluency/48/user-male-circle.png",
          }}
          style={styles.avatar}
        />
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={{ uri: "https://img.icons8.com/fluency/48/chatbot.png" }}
            style={{ width: 26, height: 26 }}
          />
          <Text style={styles.headerText}>KASU Chatbot</Text>
        </View>

        {/* Chat list */}
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          inverted
          contentContainerStyle={{ padding: 10 }}
        />

        {/* Typing indicator */}
        {isTyping && (
          <View style={[styles.messageRow, styles.rowLeft]}>
            <Image
              source={{ uri: "https://img.icons8.com/fluency/48/bot.png" }}
              style={styles.avatar}
            />
            <View style={[styles.message, styles.bot]}>
              <ActivityIndicator size="small" color="#fff" />
            </View>
          </View>
        )}

        {/* Input section */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask me about KASU..."
            placeholderTextColor="#888"
          />

          {/* 🎤 Voice button */}
          <TouchableOpacity
            onPress={listening ? stopListening : startListening}
            style={[
              styles.voiceButton,
              listening && { backgroundColor: "#b30000" },
            ]}
          >
            <Text style={{ color: "#fff", fontSize: 18 }}>
              {listening ? "■" : "🎤"}
            </Text>
          </TouchableOpacity>

          {/* Send button */}
          <TouchableOpacity style={styles.sendButton} onPress={() => sendMessage()}>
            <Text style={styles.sendText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const KASU_GREEN = "#006400";
const USER_GRAY = "#444";

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f5faf7" },
  header: {
    backgroundColor: KASU_GREEN,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    flexDirection: "row",
  },
  headerText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 6,
  },
  rowRight: { alignSelf: "flex-end" },
  rowLeft: { alignSelf: "flex-start" },
  avatar: { width: 32, height: 32, borderRadius: 16, marginHorizontal: 6 },
  message: {
    padding: 12,
    borderRadius: 20,
    maxWidth: "75%",
  },
  messageText: { fontSize: 15, color: "#fff" },
  time: { fontSize: 11, color: "#eee", marginTop: 4, textAlign: "right" },
  me: { backgroundColor: USER_GRAY },
  bot: { backgroundColor: KASU_GREEN },
  inputContainer: {
    flexDirection: "row",
    padding: 10,
    margin: 10,
    borderRadius: 30,
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    backgroundColor: "#eee",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 8,
  },
  voiceButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: USER_GRAY,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: KASU_GREEN,
    justifyContent: "center",
    alignItems: "center",
  },
  sendText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
